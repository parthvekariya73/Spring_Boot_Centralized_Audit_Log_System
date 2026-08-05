package com.auditPersist.service.httpRequest.response;

import com.auditPersist.entity.Application;
import com.auditPersist.entity.ApplicationInstance;
import com.auditPersist.entity.HttpRequest;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-08-05T11:46:49+0530",
    comments = "version: 1.5.2.Final, compiler: Eclipse JDT (IDE) 3.46.100.v20260624-0231, environment: Java 21.0.11 (Eclipse Adoptium)"
)
@Component
public class HttpRequestBasicMapperImpl implements HttpRequestBasicMapper {

    @Override
    public HttpRequestBasicDto entityToBasicDto(HttpRequest entity) {
        if ( entity == null ) {
            return null;
        }

        HttpRequestBasicDto httpRequestBasicDto = new HttpRequestBasicDto();

        httpRequestBasicDto.setApplicationInstance( applicationInstanceToApplicationInstanceDto( entity.getApplicationInstance() ) );
        httpRequestBasicDto.setDuration( entity.getDuration() );
        httpRequestBasicDto.setExceptionInput( entity.getExceptionInput() );
        httpRequestBasicDto.setExceptionOutput( entity.getExceptionOutput() );
        httpRequestBasicDto.setHost( entity.getHost() );
        httpRequestBasicDto.setId( entity.getId() );
        httpRequestBasicDto.setInputDate( entity.getInputDate() );
        httpRequestBasicDto.setInputLine( entity.getInputLine() );
        httpRequestBasicDto.setLogPath( entity.getLogPath() );
        httpRequestBasicDto.setMethod( entity.getMethod() );
        httpRequestBasicDto.setOutputDate( entity.getOutputDate() );
        httpRequestBasicDto.setOutputLine( entity.getOutputLine() );
        httpRequestBasicDto.setStatus( entity.getStatus() );
        httpRequestBasicDto.setUrl( entity.getUrl() );

        return httpRequestBasicDto;
    }

    @Override
    public List<HttpRequestBasicDto> entitiesToBasicDtos(List<HttpRequest> entities) {
        if ( entities == null ) {
            return null;
        }

        List<HttpRequestBasicDto> list = new ArrayList<HttpRequestBasicDto>( entities.size() );
        for ( HttpRequest httpRequest : entities ) {
            list.add( entityToBasicDto( httpRequest ) );
        }

        return list;
    }

    @Override
    public HttpRequest basicDtoToEntity(HttpRequestBasicDto entityDto) {
        if ( entityDto == null ) {
            return null;
        }

        HttpRequest.HttpRequestBuilder<?, ?> httpRequest = HttpRequest.builder();

        httpRequest.applicationInstance( applicationInstanceDtoToApplicationInstance( entityDto.getApplicationInstance() ) );
        httpRequest.duration( entityDto.getDuration() );
        httpRequest.exceptionInput( entityDto.getExceptionInput() );
        httpRequest.exceptionOutput( entityDto.getExceptionOutput() );
        httpRequest.host( entityDto.getHost() );
        httpRequest.id( entityDto.getId() );
        httpRequest.inputDate( entityDto.getInputDate() );
        httpRequest.inputLine( entityDto.getInputLine() );
        httpRequest.logPath( entityDto.getLogPath() );
        httpRequest.method( entityDto.getMethod() );
        httpRequest.outputDate( entityDto.getOutputDate() );
        httpRequest.outputLine( entityDto.getOutputLine() );
        httpRequest.status( entityDto.getStatus() );
        httpRequest.url( entityDto.getUrl() );

        return httpRequest.build();
    }

    @Override
    public List<HttpRequest> basicDtosToEntities(List<HttpRequestBasicDto> entitiesDto) {
        if ( entitiesDto == null ) {
            return null;
        }

        List<HttpRequest> list = new ArrayList<HttpRequest>( entitiesDto.size() );
        for ( HttpRequestBasicDto httpRequestBasicDto : entitiesDto ) {
            list.add( basicDtoToEntity( httpRequestBasicDto ) );
        }

        return list;
    }

    protected ApplicationDto applicationToApplicationDto(Application application) {
        if ( application == null ) {
            return null;
        }

        ApplicationDto applicationDto = new ApplicationDto();

        applicationDto.setCreationDate( application.getCreationDate() );
        applicationDto.setId( application.getId() );
        applicationDto.setName( application.getName() );
        applicationDto.setVersion( application.getVersion() );

        return applicationDto;
    }

    protected ApplicationInstanceDto applicationInstanceToApplicationInstanceDto(ApplicationInstance applicationInstance) {
        if ( applicationInstance == null ) {
            return null;
        }

        ApplicationInstanceDto applicationInstanceDto = new ApplicationInstanceDto();

        applicationInstanceDto.setApplication( applicationToApplicationDto( applicationInstance.getApplication() ) );
        applicationInstanceDto.setCreationDate( applicationInstance.getCreationDate() );
        applicationInstanceDto.setId( applicationInstance.getId() );

        return applicationInstanceDto;
    }

    protected Application applicationDtoToApplication(ApplicationDto applicationDto) {
        if ( applicationDto == null ) {
            return null;
        }

        Application.ApplicationBuilder<?, ?> application = Application.builder();

        application.creationDate( applicationDto.getCreationDate() );
        application.id( applicationDto.getId() );
        application.name( applicationDto.getName() );
        application.version( applicationDto.getVersion() );

        return application.build();
    }

    protected ApplicationInstance applicationInstanceDtoToApplicationInstance(ApplicationInstanceDto applicationInstanceDto) {
        if ( applicationInstanceDto == null ) {
            return null;
        }

        ApplicationInstance.ApplicationInstanceBuilder<?, ?> applicationInstance = ApplicationInstance.builder();

        applicationInstance.application( applicationDtoToApplication( applicationInstanceDto.getApplication() ) );
        applicationInstance.creationDate( applicationInstanceDto.getCreationDate() );
        applicationInstance.id( applicationInstanceDto.getId() );

        return applicationInstance.build();
    }
}
