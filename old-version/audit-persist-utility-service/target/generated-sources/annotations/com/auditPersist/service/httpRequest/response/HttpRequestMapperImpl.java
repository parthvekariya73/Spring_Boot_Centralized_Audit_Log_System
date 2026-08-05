package com.auditPersist.service.httpRequest.response;

import com.auditPersist.entity.Application;
import com.auditPersist.entity.ApplicationInstance;
import com.auditPersist.entity.BusinessRequest;
import com.auditPersist.entity.FunctionRequest;
import com.auditPersist.entity.FunctionRequestArgument;
import com.auditPersist.entity.HttpRequest;
import com.auditPersist.entity.HttpRequestHeader;
import com.auditPersist.entity.HttpRequestParameter;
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
public class HttpRequestMapperImpl implements HttpRequestMapper {

    @Override
    public HttpRequestDto entityToBasicDto(HttpRequest entity) {
        if ( entity == null ) {
            return null;
        }

        HttpRequestDto httpRequestDto = new HttpRequestDto();

        httpRequestDto.setApplicationInstance( applicationInstanceToApplicationInstanceDto( entity.getApplicationInstance() ) );
        httpRequestDto.setBusinessRequests( businessRequestListToBusinessRequestDtoList( entity.getBusinessRequests() ) );
        httpRequestDto.setDuration( entity.getDuration() );
        httpRequestDto.setExceptionInput( entity.getExceptionInput() );
        httpRequestDto.setExceptionOutput( entity.getExceptionOutput() );
        httpRequestDto.setFunctionRequests( functionRequestListToFunctionRequestDtoList( entity.getFunctionRequests() ) );
        httpRequestDto.setHeaders( httpRequestHeaderListToHttpRequestHeaderDtoList( entity.getHeaders() ) );
        httpRequestDto.setHost( entity.getHost() );
        httpRequestDto.setId( entity.getId() );
        httpRequestDto.setInputDate( entity.getInputDate() );
        httpRequestDto.setInputLine( entity.getInputLine() );
        httpRequestDto.setLogPath( entity.getLogPath() );
        httpRequestDto.setMethod( entity.getMethod() );
        httpRequestDto.setOutputDate( entity.getOutputDate() );
        httpRequestDto.setOutputLine( entity.getOutputLine() );
        httpRequestDto.setParameters( httpRequestParameterListToHttpRequestParameterDtoList( entity.getParameters() ) );
        httpRequestDto.setStatus( entity.getStatus() );
        httpRequestDto.setUrl( entity.getUrl() );

        return httpRequestDto;
    }

    @Override
    public List<HttpRequestDto> entitiesToBasicDtos(List<HttpRequest> entities) {
        if ( entities == null ) {
            return null;
        }

        List<HttpRequestDto> list = new ArrayList<HttpRequestDto>( entities.size() );
        for ( HttpRequest httpRequest : entities ) {
            list.add( entityToBasicDto( httpRequest ) );
        }

        return list;
    }

    @Override
    public HttpRequest basicDtoToEntity(HttpRequestDto entityDto) {
        if ( entityDto == null ) {
            return null;
        }

        HttpRequest.HttpRequestBuilder<?, ?> httpRequest = HttpRequest.builder();

        httpRequest.applicationInstance( applicationInstanceDtoToApplicationInstance( entityDto.getApplicationInstance() ) );
        httpRequest.businessRequests( businessRequestDtoListToBusinessRequestList( entityDto.getBusinessRequests() ) );
        httpRequest.duration( entityDto.getDuration() );
        httpRequest.exceptionInput( entityDto.getExceptionInput() );
        httpRequest.exceptionOutput( entityDto.getExceptionOutput() );
        httpRequest.functionRequests( functionRequestDtoListToFunctionRequestList( entityDto.getFunctionRequests() ) );
        httpRequest.headers( httpRequestHeaderDtoListToHttpRequestHeaderList( entityDto.getHeaders() ) );
        httpRequest.host( entityDto.getHost() );
        httpRequest.id( entityDto.getId() );
        httpRequest.inputDate( entityDto.getInputDate() );
        httpRequest.inputLine( entityDto.getInputLine() );
        httpRequest.logPath( entityDto.getLogPath() );
        httpRequest.method( entityDto.getMethod() );
        httpRequest.outputDate( entityDto.getOutputDate() );
        httpRequest.outputLine( entityDto.getOutputLine() );
        httpRequest.parameters( httpRequestParameterDtoListToHttpRequestParameterList( entityDto.getParameters() ) );
        httpRequest.status( entityDto.getStatus() );
        httpRequest.url( entityDto.getUrl() );

        return httpRequest.build();
    }

    @Override
    public List<HttpRequest> basicDtosToEntities(List<HttpRequestDto> entitiesDto) {
        if ( entitiesDto == null ) {
            return null;
        }

        List<HttpRequest> list = new ArrayList<HttpRequest>( entitiesDto.size() );
        for ( HttpRequestDto httpRequestDto : entitiesDto ) {
            list.add( basicDtoToEntity( httpRequestDto ) );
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

    protected BusinessRequestDto businessRequestToBusinessRequestDto(BusinessRequest businessRequest) {
        if ( businessRequest == null ) {
            return null;
        }

        BusinessRequestDto businessRequestDto = new BusinessRequestDto();

        businessRequestDto.setContent( businessRequest.getContent() );
        businessRequestDto.setException( businessRequest.getException() );
        businessRequestDto.setId( businessRequest.getId() );
        businessRequestDto.setInputDate( businessRequest.getInputDate() );
        businessRequestDto.setInputLine( businessRequest.getInputLine() );
        businessRequestDto.setParentTreeStatus( businessRequest.getParentTreeStatus() );
        businessRequestDto.setType( businessRequest.getType() );

        return businessRequestDto;
    }

    protected List<BusinessRequestDto> businessRequestListToBusinessRequestDtoList(List<BusinessRequest> list) {
        if ( list == null ) {
            return null;
        }

        List<BusinessRequestDto> list1 = new ArrayList<BusinessRequestDto>( list.size() );
        for ( BusinessRequest businessRequest : list ) {
            list1.add( businessRequestToBusinessRequestDto( businessRequest ) );
        }

        return list1;
    }

    protected FunctionRequestArgumentDto functionRequestArgumentToFunctionRequestArgumentDto(FunctionRequestArgument functionRequestArgument) {
        if ( functionRequestArgument == null ) {
            return null;
        }

        FunctionRequestArgumentDto functionRequestArgumentDto = new FunctionRequestArgumentDto();

        functionRequestArgumentDto.setContent( functionRequestArgument.getContent() );
        functionRequestArgumentDto.setId( functionRequestArgument.getId() );
        functionRequestArgumentDto.setType( functionRequestArgument.getType() );

        return functionRequestArgumentDto;
    }

    protected List<FunctionRequestArgumentDto> functionRequestArgumentListToFunctionRequestArgumentDtoList(List<FunctionRequestArgument> list) {
        if ( list == null ) {
            return null;
        }

        List<FunctionRequestArgumentDto> list1 = new ArrayList<FunctionRequestArgumentDto>( list.size() );
        for ( FunctionRequestArgument functionRequestArgument : list ) {
            list1.add( functionRequestArgumentToFunctionRequestArgumentDto( functionRequestArgument ) );
        }

        return list1;
    }

    protected FunctionRequestParentDto functionRequestToFunctionRequestParentDto(FunctionRequest functionRequest) {
        if ( functionRequest == null ) {
            return null;
        }

        FunctionRequestParentDto functionRequestParentDto = new FunctionRequestParentDto();

        functionRequestParentDto.setId( functionRequest.getId() );
        functionRequestParentDto.setParent( functionRequestToFunctionRequestParentDto( functionRequest.getParent() ) );

        return functionRequestParentDto;
    }

    protected FunctionRequestDto functionRequestToFunctionRequestDto(FunctionRequest functionRequest) {
        if ( functionRequest == null ) {
            return null;
        }

        FunctionRequestDto functionRequestDto = new FunctionRequestDto();

        functionRequestDto.setArguments( functionRequestArgumentListToFunctionRequestArgumentDtoList( functionRequest.getArguments() ) );
        functionRequestDto.setBusinessRequests( businessRequestListToBusinessRequestDtoList( functionRequest.getBusinessRequests() ) );
        functionRequestDto.setDuration( functionRequest.getDuration() );
        functionRequestDto.setException( functionRequestToFunctionRequestDto( functionRequest.getException() ) );
        functionRequestDto.setExceptionInput( functionRequest.getExceptionInput() );
        functionRequestDto.setExceptionOutput( functionRequest.getExceptionOutput() );
        functionRequestDto.setFunctionName( functionRequest.getFunctionName() );
        functionRequestDto.setId( functionRequest.getId() );
        functionRequestDto.setInputDate( functionRequest.getInputDate() );
        functionRequestDto.setInputLine( functionRequest.getInputLine() );
        functionRequestDto.setOutputDate( functionRequest.getOutputDate() );
        functionRequestDto.setOutputLine( functionRequest.getOutputLine() );
        functionRequestDto.setPackagePath( functionRequest.getPackagePath() );
        functionRequestDto.setParent( functionRequestToFunctionRequestParentDto( functionRequest.getParent() ) );
        functionRequestDto.setParentTreeStatus( functionRequest.getParentTreeStatus() );
        functionRequestDto.setPath( functionRequest.getPath() );
        functionRequestDto.setReturnContent( functionRequest.getReturnContent() );
        functionRequestDto.setReturnType( functionRequest.getReturnType() );
        functionRequestDto.setType( functionRequest.getType() );

        return functionRequestDto;
    }

    protected List<FunctionRequestDto> functionRequestListToFunctionRequestDtoList(List<FunctionRequest> list) {
        if ( list == null ) {
            return null;
        }

        List<FunctionRequestDto> list1 = new ArrayList<FunctionRequestDto>( list.size() );
        for ( FunctionRequest functionRequest : list ) {
            list1.add( functionRequestToFunctionRequestDto( functionRequest ) );
        }

        return list1;
    }

    protected HttpRequestHeaderDto httpRequestHeaderToHttpRequestHeaderDto(HttpRequestHeader httpRequestHeader) {
        if ( httpRequestHeader == null ) {
            return null;
        }

        HttpRequestHeaderDto httpRequestHeaderDto = new HttpRequestHeaderDto();

        httpRequestHeaderDto.setContent( httpRequestHeader.getContent() );
        httpRequestHeaderDto.setHeader( httpRequestHeader.getHeader() );
        httpRequestHeaderDto.setId( httpRequestHeader.getId() );

        return httpRequestHeaderDto;
    }

    protected List<HttpRequestHeaderDto> httpRequestHeaderListToHttpRequestHeaderDtoList(List<HttpRequestHeader> list) {
        if ( list == null ) {
            return null;
        }

        List<HttpRequestHeaderDto> list1 = new ArrayList<HttpRequestHeaderDto>( list.size() );
        for ( HttpRequestHeader httpRequestHeader : list ) {
            list1.add( httpRequestHeaderToHttpRequestHeaderDto( httpRequestHeader ) );
        }

        return list1;
    }

    protected HttpRequestParameterDto httpRequestParameterToHttpRequestParameterDto(HttpRequestParameter httpRequestParameter) {
        if ( httpRequestParameter == null ) {
            return null;
        }

        HttpRequestParameterDto httpRequestParameterDto = new HttpRequestParameterDto();

        httpRequestParameterDto.setContent( httpRequestParameter.getContent() );
        httpRequestParameterDto.setId( httpRequestParameter.getId() );
        httpRequestParameterDto.setParameter( httpRequestParameter.getParameter() );

        return httpRequestParameterDto;
    }

    protected List<HttpRequestParameterDto> httpRequestParameterListToHttpRequestParameterDtoList(List<HttpRequestParameter> list) {
        if ( list == null ) {
            return null;
        }

        List<HttpRequestParameterDto> list1 = new ArrayList<HttpRequestParameterDto>( list.size() );
        for ( HttpRequestParameter httpRequestParameter : list ) {
            list1.add( httpRequestParameterToHttpRequestParameterDto( httpRequestParameter ) );
        }

        return list1;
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

    protected BusinessRequest businessRequestDtoToBusinessRequest(BusinessRequestDto businessRequestDto) {
        if ( businessRequestDto == null ) {
            return null;
        }

        BusinessRequest.BusinessRequestBuilder<?, ?> businessRequest = BusinessRequest.builder();

        businessRequest.content( businessRequestDto.getContent() );
        businessRequest.exception( businessRequestDto.getException() );
        businessRequest.id( businessRequestDto.getId() );
        businessRequest.inputDate( businessRequestDto.getInputDate() );
        businessRequest.inputLine( businessRequestDto.getInputLine() );
        businessRequest.parentTreeStatus( businessRequestDto.getParentTreeStatus() );
        businessRequest.type( businessRequestDto.getType() );

        return businessRequest.build();
    }

    protected List<BusinessRequest> businessRequestDtoListToBusinessRequestList(List<BusinessRequestDto> list) {
        if ( list == null ) {
            return null;
        }

        List<BusinessRequest> list1 = new ArrayList<BusinessRequest>( list.size() );
        for ( BusinessRequestDto businessRequestDto : list ) {
            list1.add( businessRequestDtoToBusinessRequest( businessRequestDto ) );
        }

        return list1;
    }

    protected FunctionRequestArgument functionRequestArgumentDtoToFunctionRequestArgument(FunctionRequestArgumentDto functionRequestArgumentDto) {
        if ( functionRequestArgumentDto == null ) {
            return null;
        }

        FunctionRequestArgument.FunctionRequestArgumentBuilder<?, ?> functionRequestArgument = FunctionRequestArgument.builder();

        functionRequestArgument.content( functionRequestArgumentDto.getContent() );
        functionRequestArgument.id( functionRequestArgumentDto.getId() );
        functionRequestArgument.type( functionRequestArgumentDto.getType() );

        return functionRequestArgument.build();
    }

    protected List<FunctionRequestArgument> functionRequestArgumentDtoListToFunctionRequestArgumentList(List<FunctionRequestArgumentDto> list) {
        if ( list == null ) {
            return null;
        }

        List<FunctionRequestArgument> list1 = new ArrayList<FunctionRequestArgument>( list.size() );
        for ( FunctionRequestArgumentDto functionRequestArgumentDto : list ) {
            list1.add( functionRequestArgumentDtoToFunctionRequestArgument( functionRequestArgumentDto ) );
        }

        return list1;
    }

    protected FunctionRequest functionRequestParentDtoToFunctionRequest(FunctionRequestParentDto functionRequestParentDto) {
        if ( functionRequestParentDto == null ) {
            return null;
        }

        FunctionRequest.FunctionRequestBuilder<?, ?> functionRequest = FunctionRequest.builder();

        functionRequest.id( functionRequestParentDto.getId() );
        functionRequest.parent( functionRequestParentDtoToFunctionRequest( functionRequestParentDto.getParent() ) );

        return functionRequest.build();
    }

    protected FunctionRequest functionRequestDtoToFunctionRequest(FunctionRequestDto functionRequestDto) {
        if ( functionRequestDto == null ) {
            return null;
        }

        FunctionRequest.FunctionRequestBuilder<?, ?> functionRequest = FunctionRequest.builder();

        functionRequest.arguments( functionRequestArgumentDtoListToFunctionRequestArgumentList( functionRequestDto.getArguments() ) );
        functionRequest.businessRequests( businessRequestDtoListToBusinessRequestList( functionRequestDto.getBusinessRequests() ) );
        functionRequest.duration( functionRequestDto.getDuration() );
        functionRequest.exception( functionRequestDtoToFunctionRequest( functionRequestDto.getException() ) );
        functionRequest.exceptionInput( functionRequestDto.getExceptionInput() );
        functionRequest.exceptionOutput( functionRequestDto.getExceptionOutput() );
        functionRequest.functionName( functionRequestDto.getFunctionName() );
        functionRequest.id( functionRequestDto.getId() );
        functionRequest.inputDate( functionRequestDto.getInputDate() );
        functionRequest.inputLine( functionRequestDto.getInputLine() );
        functionRequest.outputDate( functionRequestDto.getOutputDate() );
        functionRequest.outputLine( functionRequestDto.getOutputLine() );
        functionRequest.packagePath( functionRequestDto.getPackagePath() );
        functionRequest.parent( functionRequestParentDtoToFunctionRequest( functionRequestDto.getParent() ) );
        functionRequest.parentTreeStatus( functionRequestDto.getParentTreeStatus() );
        functionRequest.path( functionRequestDto.getPath() );
        functionRequest.returnContent( functionRequestDto.getReturnContent() );
        functionRequest.returnType( functionRequestDto.getReturnType() );
        functionRequest.type( functionRequestDto.getType() );

        return functionRequest.build();
    }

    protected List<FunctionRequest> functionRequestDtoListToFunctionRequestList(List<FunctionRequestDto> list) {
        if ( list == null ) {
            return null;
        }

        List<FunctionRequest> list1 = new ArrayList<FunctionRequest>( list.size() );
        for ( FunctionRequestDto functionRequestDto : list ) {
            list1.add( functionRequestDtoToFunctionRequest( functionRequestDto ) );
        }

        return list1;
    }

    protected HttpRequestHeader httpRequestHeaderDtoToHttpRequestHeader(HttpRequestHeaderDto httpRequestHeaderDto) {
        if ( httpRequestHeaderDto == null ) {
            return null;
        }

        HttpRequestHeader.HttpRequestHeaderBuilder<?, ?> httpRequestHeader = HttpRequestHeader.builder();

        httpRequestHeader.content( httpRequestHeaderDto.getContent() );
        httpRequestHeader.header( httpRequestHeaderDto.getHeader() );
        httpRequestHeader.id( httpRequestHeaderDto.getId() );

        return httpRequestHeader.build();
    }

    protected List<HttpRequestHeader> httpRequestHeaderDtoListToHttpRequestHeaderList(List<HttpRequestHeaderDto> list) {
        if ( list == null ) {
            return null;
        }

        List<HttpRequestHeader> list1 = new ArrayList<HttpRequestHeader>( list.size() );
        for ( HttpRequestHeaderDto httpRequestHeaderDto : list ) {
            list1.add( httpRequestHeaderDtoToHttpRequestHeader( httpRequestHeaderDto ) );
        }

        return list1;
    }

    protected HttpRequestParameter httpRequestParameterDtoToHttpRequestParameter(HttpRequestParameterDto httpRequestParameterDto) {
        if ( httpRequestParameterDto == null ) {
            return null;
        }

        HttpRequestParameter.HttpRequestParameterBuilder<?, ?> httpRequestParameter = HttpRequestParameter.builder();

        httpRequestParameter.content( httpRequestParameterDto.getContent() );
        httpRequestParameter.id( httpRequestParameterDto.getId() );
        httpRequestParameter.parameter( httpRequestParameterDto.getParameter() );

        return httpRequestParameter.build();
    }

    protected List<HttpRequestParameter> httpRequestParameterDtoListToHttpRequestParameterList(List<HttpRequestParameterDto> list) {
        if ( list == null ) {
            return null;
        }

        List<HttpRequestParameter> list1 = new ArrayList<HttpRequestParameter>( list.size() );
        for ( HttpRequestParameterDto httpRequestParameterDto : list ) {
            list1.add( httpRequestParameterDtoToHttpRequestParameter( httpRequestParameterDto ) );
        }

        return list1;
    }
}
