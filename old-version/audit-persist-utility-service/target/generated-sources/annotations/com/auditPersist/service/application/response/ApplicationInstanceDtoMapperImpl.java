package com.auditPersist.service.application.response;

import com.auditPersist.entity.ApplicationInstance;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-08-27T13:43:57+0530",
    comments = "version: 1.5.2.Final, compiler: Eclipse JDT (IDE) 3.46.100.v20260624-0231, environment: Java 21.0.11 (Eclipse Adoptium)"
)
@Component
public class ApplicationInstanceDtoMapperImpl implements ApplicationInstanceDtoMapper {

    @Override
    public ApplicationInstanceDto entityToBasicDto(ApplicationInstance entity) {
        if ( entity == null ) {
            return null;
        }

        ApplicationInstanceDto applicationInstanceDto = new ApplicationInstanceDto();

        applicationInstanceDto.setCreationDate( entity.getCreationDate() );
        applicationInstanceDto.setId( entity.getId() );

        return applicationInstanceDto;
    }

    @Override
    public List<ApplicationInstanceDto> entitiesToBasicDtos(List<ApplicationInstance> entities) {
        if ( entities == null ) {
            return null;
        }

        List<ApplicationInstanceDto> list = new ArrayList<ApplicationInstanceDto>( entities.size() );
        for ( ApplicationInstance applicationInstance : entities ) {
            list.add( entityToBasicDto( applicationInstance ) );
        }

        return list;
    }

    @Override
    public ApplicationInstance basicDtoToEntity(ApplicationInstanceDto entityDto) {
        if ( entityDto == null ) {
            return null;
        }

        ApplicationInstance.ApplicationInstanceBuilder<?, ?> applicationInstance = ApplicationInstance.builder();

        applicationInstance.creationDate( entityDto.getCreationDate() );
        applicationInstance.id( entityDto.getId() );

        return applicationInstance.build();
    }

    @Override
    public List<ApplicationInstance> basicDtosToEntities(List<ApplicationInstanceDto> entitiesDto) {
        if ( entitiesDto == null ) {
            return null;
        }

        List<ApplicationInstance> list = new ArrayList<ApplicationInstance>( entitiesDto.size() );
        for ( ApplicationInstanceDto applicationInstanceDto : entitiesDto ) {
            list.add( basicDtoToEntity( applicationInstanceDto ) );
        }

        return list;
    }
}
