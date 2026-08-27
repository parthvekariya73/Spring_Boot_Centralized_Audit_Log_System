package com.auditPersist.service.application.response;

import com.auditPersist.entity.Application;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-08-27T13:43:58+0530",
    comments = "version: 1.5.2.Final, compiler: Eclipse JDT (IDE) 3.46.100.v20260624-0231, environment: Java 21.0.11 (Eclipse Adoptium)"
)
@Component
public class ApplicationDtoMapperImpl implements ApplicationDtoMapper {

    @Override
    public ApplicationDto entityToBasicDto(Application entity) {
        if ( entity == null ) {
            return null;
        }

        ApplicationDto applicationDto = new ApplicationDto();

        applicationDto.setCreationDate( entity.getCreationDate() );
        applicationDto.setId( entity.getId() );
        applicationDto.setName( entity.getName() );
        applicationDto.setVersion( entity.getVersion() );

        return applicationDto;
    }

    @Override
    public List<ApplicationDto> entitiesToBasicDtos(List<Application> entities) {
        if ( entities == null ) {
            return null;
        }

        List<ApplicationDto> list = new ArrayList<ApplicationDto>( entities.size() );
        for ( Application application : entities ) {
            list.add( entityToBasicDto( application ) );
        }

        return list;
    }

    @Override
    public Application basicDtoToEntity(ApplicationDto entityDto) {
        if ( entityDto == null ) {
            return null;
        }

        Application.ApplicationBuilder<?, ?> application = Application.builder();

        application.creationDate( entityDto.getCreationDate() );
        application.id( entityDto.getId() );
        application.name( entityDto.getName() );
        application.version( entityDto.getVersion() );

        return application.build();
    }

    @Override
    public List<Application> basicDtosToEntities(List<ApplicationDto> entitiesDto) {
        if ( entitiesDto == null ) {
            return null;
        }

        List<Application> list = new ArrayList<Application>( entitiesDto.size() );
        for ( ApplicationDto applicationDto : entitiesDto ) {
            list.add( basicDtoToEntity( applicationDto ) );
        }

        return list;
    }
}
