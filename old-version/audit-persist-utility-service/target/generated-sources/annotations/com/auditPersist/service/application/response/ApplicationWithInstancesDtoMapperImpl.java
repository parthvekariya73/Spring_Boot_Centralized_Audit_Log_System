package com.auditPersist.service.application.response;

import com.auditPersist.entity.Application;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-08-27T13:43:59+0530",
    comments = "version: 1.5.2.Final, compiler: Eclipse JDT (IDE) 3.46.100.v20260624-0231, environment: Java 21.0.11 (Eclipse Adoptium)"
)
@Component
public class ApplicationWithInstancesDtoMapperImpl implements ApplicationWithInstancesDtoMapper {

    @Autowired
    private ApplicationInstanceDtoMapper applicationInstanceDtoMapper;

    @Override
    public ApplicationWithInstancesDto entityToBasicDto(Application entity) {
        if ( entity == null ) {
            return null;
        }

        ApplicationWithInstancesDto applicationWithInstancesDto = new ApplicationWithInstancesDto();

        applicationWithInstancesDto.setApplicationInstances( applicationInstanceDtoMapper.entitiesToBasicDtos( entity.getApplicationInstances() ) );
        applicationWithInstancesDto.setCreationDate( entity.getCreationDate() );
        applicationWithInstancesDto.setId( entity.getId() );
        applicationWithInstancesDto.setName( entity.getName() );
        applicationWithInstancesDto.setVersion( entity.getVersion() );

        return applicationWithInstancesDto;
    }

    @Override
    public List<ApplicationWithInstancesDto> entitiesToBasicDtos(List<Application> entities) {
        if ( entities == null ) {
            return null;
        }

        List<ApplicationWithInstancesDto> list = new ArrayList<ApplicationWithInstancesDto>( entities.size() );
        for ( Application application : entities ) {
            list.add( entityToBasicDto( application ) );
        }

        return list;
    }

    @Override
    public Application basicDtoToEntity(ApplicationWithInstancesDto entityDto) {
        if ( entityDto == null ) {
            return null;
        }

        Application.ApplicationBuilder<?, ?> application = Application.builder();

        application.applicationInstances( applicationInstanceDtoMapper.basicDtosToEntities( entityDto.getApplicationInstances() ) );
        application.creationDate( entityDto.getCreationDate() );
        application.id( entityDto.getId() );
        application.name( entityDto.getName() );
        application.version( entityDto.getVersion() );

        return application.build();
    }

    @Override
    public List<Application> basicDtosToEntities(List<ApplicationWithInstancesDto> entitiesDto) {
        if ( entitiesDto == null ) {
            return null;
        }

        List<Application> list = new ArrayList<Application>( entitiesDto.size() );
        for ( ApplicationWithInstancesDto applicationWithInstancesDto : entitiesDto ) {
            list.add( basicDtoToEntity( applicationWithInstancesDto ) );
        }

        return list;
    }
}
