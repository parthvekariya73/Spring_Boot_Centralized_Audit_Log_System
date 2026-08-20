package com.auditmesh.starter.queue;

import com.auditmesh.starter.config.AuditMeshProperties;
import com.auditmesh.starter.model.AuditEvent;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.serialization.StringSerializer;
import org.apache.kafka.clients.producer.KafkaProducer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;

/**
 * AuditMesh v2 — Kafka Audit Publisher.
 *
 * <p>Sends audit events to the Kafka topic configured by
 * {@code auditmesh.audit.kafka-topic} (default: {@code auditmesh-events}).
 *
 * <p>Features:
 * <ul>
 *   <li>Non-blocking: events go to an in-memory {@link ArrayBlockingQueue}
 *   <li>Batched: drains up to {@code batchSize} events per flush cycle
 *   <li>Fire-and-forget: Kafka ack logged but never blocks caller thread
 *   <li>Graceful shutdown: flushes remaining events before stopping
 * </ul>
 */
public class KafkaAuditPublisher implements AuditPublisher {

    private static final Logger log = LoggerFactory.getLogger(KafkaAuditPublisher.class);

    private final BlockingQueue<AuditEvent>   eventQueue;
    private final ScheduledExecutorService    scheduler;
    private final AuditMeshProperties         properties;
    private final KafkaProducer<String, String> producer;
    private final ObjectMapper                objectMapper;

    private final AtomicLong totalEnqueued = new AtomicLong(0);
    private final AtomicLong totalDropped  = new AtomicLong(0);
    private final AtomicLong totalFlushed  = new AtomicLong(0);

    public KafkaAuditPublisher(AuditMeshProperties properties) {
        this.properties  = properties;
        this.eventQueue  = new ArrayBlockingQueue<>(properties.getRingBufferSize());
        this.objectMapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        this.producer    = buildKafkaProducer();
        this.scheduler   = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "auditmesh-kafka-flusher");
            t.setDaemon(true);
            return t;
        });

        this.scheduler.scheduleWithFixedDelay(
                this::flushBatch,
                properties.getFlushIntervalMs(),
                properties.getFlushIntervalMs(),
                TimeUnit.MILLISECONDS
        );

        log.info("AuditMesh Kafka publisher started | topic={} ringBuffer={} batchSize={} servers={}",
                properties.getKafkaTopic(),
                properties.getRingBufferSize(),
                properties.getBatchSize(),
                properties.getKafkaBootstrapServers());
    }

    public void enqueue(AuditEvent event) {
        if (!properties.isEnabled() || event == null) return;
        boolean offered = eventQueue.offer(event);
        if (offered) {
            totalEnqueued.incrementAndGet();
        } else {
            long dropped = totalDropped.incrementAndGet();
            if (dropped % 1000 == 1) {
                log.warn("AuditMesh Kafka queue full — dropping events! Total dropped: {}.", dropped);
            }
        }
    }

    private void flushBatch() {
        try {
            if (eventQueue.isEmpty()) return;

            List<AuditEvent> batch = new ArrayList<>(properties.getBatchSize());
            eventQueue.drainTo(batch, properties.getBatchSize());
            if (batch.isEmpty()) return;

            for (AuditEvent event : batch) {
                sendToKafka(event);
            }
            totalFlushed.addAndGet(batch.size());
            log.debug("AuditMesh Kafka: flushed {} event(s) to topic={}", batch.size(), properties.getKafkaTopic());
        } catch (Throwable t) {
            log.error("AuditMesh Kafka: unexpected error in flusher thread: {}", t.getMessage(), t);
        }
    }

    private void sendToKafka(AuditEvent event) {
        try {
            String payload = objectMapper.writeValueAsString(event);
            String key     = properties.getInstanceId();
            ProducerRecord<String, String> record =
                    new ProducerRecord<>(properties.getKafkaTopic(), key, payload);

            producer.send(record, (metadata, ex) -> {
                if (ex != null) {
                    log.error("AuditMesh Kafka: send failed to topic={} key={}: {}", 
                            properties.getKafkaTopic(), key, ex.getMessage(), ex);
                } else {
                    log.trace("AuditMesh Kafka: sent to partition={} offset={}",
                            metadata.partition(), metadata.offset());
                }
            });
        } catch (JsonProcessingException ex) {
            log.error("AuditMesh Kafka: failed to serialize event: {}", ex.getMessage());
        }
    }

    private KafkaProducer<String, String> buildKafkaProducer() {
        Properties props = new Properties();
        props.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG,   properties.getKafkaBootstrapServers());
        props.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG,   StringSerializer.class.getName());
        props.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        props.put(ProducerConfig.ACKS_CONFIG,                "1");      // Leader ack — balance speed/safety
        props.put(ProducerConfig.RETRIES_CONFIG,             "3");
        props.put(ProducerConfig.LINGER_MS_CONFIG,           "10");     // Micro-batch 10ms
        props.put(ProducerConfig.BATCH_SIZE_CONFIG,          "65536");  // 64KB batch
        props.put(ProducerConfig.COMPRESSION_TYPE_CONFIG,    "lz4");    // Compress batches
        props.put(ProducerConfig.MAX_BLOCK_MS_CONFIG,        "1000");   // Never block caller >1s
        return new KafkaProducer<>(props);
    }

    // ── Metrics ────────────────────────────────────────────────────────────────
    public long getTotalEnqueued() { return totalEnqueued.get(); }
    public long getTotalDropped()  { return totalDropped.get(); }
    public long getTotalFlushed()  { return totalFlushed.get(); }
    public int  getQueueSize()     { return eventQueue.size(); }

    public void shutdown() {
        log.info("AuditMesh Kafka publisher shutting down...");
        try {
            scheduler.shutdown();
            if (!scheduler.awaitTermination(5, TimeUnit.SECONDS)) {
                scheduler.shutdownNow();
            }
            flushBatch(); // Final drain
            producer.flush();
            producer.close(Duration.ofSeconds(5));
            log.info("AuditMesh Kafka publisher stopped. enqueued={} flushed={} dropped={}",
                    totalEnqueued.get(), totalFlushed.get(), totalDropped.get());
        } catch (Exception ignored) {}
    }
}
