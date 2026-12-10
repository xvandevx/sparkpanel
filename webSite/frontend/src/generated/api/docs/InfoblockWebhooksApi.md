# InfoblockWebhooksApi

All URIs are relative to *http://localhost*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**deliveriesControllerClear**](#deliveriescontrollerclear) | **POST** /api/infoblocks/webhooks/deliveries/clear | Очистить доставки: ошибки или всё — хука или всех|
|[**deliveriesControllerPage**](#deliveriescontrollerpage) | **GET** /api/infoblocks/webhooks/deliveries | Доставки за сутки, новые сверху: по хуку, ошибки или проверки|
|[**deliveriesControllerRetry**](#deliveriescontrollerretry) | **POST** /api/infoblocks/webhooks/deliveries/{id}/retry | Отправить доставку ещё раз: то же тело, попытки заново|
|[**deliveriesControllerRetryErrors**](#deliveriescontrollerretryerrors) | **POST** /api/infoblocks/webhooks/deliveries/retry-errors | Отправить ещё раз все ошибки — хука или всех|
|[**webhooksControllerCreate**](#webhookscontrollercreate) | **POST** /api/infoblocks/webhooks | Добавить веб-хук; адрес и подписка — значениями свойств, секрет панель заведёт сама|
|[**webhooksControllerFindAll**](#webhookscontrollerfindall) | **GET** /api/infoblocks/webhooks | Веб-хуки, новые сверху|
|[**webhooksControllerRemove**](#webhookscontrollerremove) | **DELETE** /api/infoblocks/webhooks/{id} | Удалить веб-хук вместе с его доставками|
|[**webhooksControllerReset**](#webhookscontrollerreset) | **POST** /api/infoblocks/webhooks/reset | Сбросить кеш на всех сайтах: включённым хукам уйдёт &#x60;reset&#x60;|
|[**webhooksControllerUpdate**](#webhookscontrollerupdate) | **PATCH** /api/infoblocks/webhooks/{id} | Поправить веб-хук: название, активность, попытки и паузу между ними|

# **deliveriesControllerClear**
> DeliveriesCountDto deliveriesControllerClear(clearDeliveriesDto)


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration,
    ClearDeliveriesDto
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

let clearDeliveriesDto: ClearDeliveriesDto; //

const { status, data } = await apiInstance.deliveriesControllerClear(
    clearDeliveriesDto
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **clearDeliveriesDto** | **ClearDeliveriesDto**|  | |


### Return type

**DeliveriesCountDto**

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** |  |  -  |
|**403** | Только у главного администратора |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **deliveriesControllerPage**
> DeliveriesPageDto deliveriesControllerPage()


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

let webhookId: number; //Только этот хук; не прислали — все (optional) (default to undefined)
let view: 'all' | 'errors' | 'checks'; // (optional) (default to undefined)
let page: number; // (optional) (default to undefined)
let pageSize: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.deliveriesControllerPage(
    webhookId,
    view,
    page,
    pageSize
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **webhookId** | [**number**] | Только этот хук; не прислали — все | (optional) defaults to undefined|
| **view** | [**&#39;all&#39; | &#39;errors&#39; | &#39;checks&#39;**]**Array<&#39;all&#39; &#124; &#39;errors&#39; &#124; &#39;checks&#39;>** |  | (optional) defaults to undefined|
| **page** | [**number**] |  | (optional) defaults to undefined|
| **pageSize** | [**number**] |  | (optional) defaults to undefined|


### Return type

**DeliveriesPageDto**

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** |  |  -  |
|**403** | Только у главного администратора |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **deliveriesControllerRetry**
> DeliveryDto deliveriesControllerRetry()


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.deliveriesControllerRetry(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DeliveryDto**

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** |  |  -  |
|**403** | Только у главного администратора |  -  |
|**404** | Доставка не найдена |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **deliveriesControllerRetryErrors**
> DeliveriesCountDto deliveriesControllerRetryErrors(deliveriesScopeDto)


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration,
    DeliveriesScopeDto
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

let deliveriesScopeDto: DeliveriesScopeDto; //

const { status, data } = await apiInstance.deliveriesControllerRetryErrors(
    deliveriesScopeDto
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **deliveriesScopeDto** | **DeliveriesScopeDto**|  | |


### Return type

**DeliveriesCountDto**

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** |  |  -  |
|**403** | Только у главного администратора |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhooksControllerCreate**
> WebhookDto webhooksControllerCreate(saveWebhookDto)


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration,
    SaveWebhookDto
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

let saveWebhookDto: SaveWebhookDto; //

const { status, data } = await apiInstance.webhooksControllerCreate(
    saveWebhookDto
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **saveWebhookDto** | **SaveWebhookDto**|  | |


### Return type

**WebhookDto**

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** |  |  -  |
|**400** | Не заполнено название |  -  |
|**403** | Только у главного администратора |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhooksControllerFindAll**
> Array<WebhookDto> webhooksControllerFindAll()


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

const { status, data } = await apiInstance.webhooksControllerFindAll();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<WebhookDto>**

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** |  |  -  |
|**403** | Только у главного администратора |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhooksControllerRemove**
> webhooksControllerRemove()


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.webhooksControllerRemove(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

void (empty response body)

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: Not defined


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | Удалён |  -  |
|**403** | Только у главного администратора |  -  |
|**404** | Веб-хук не найден |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhooksControllerReset**
> webhooksControllerReset()


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

const { status, data } = await apiInstance.webhooksControllerReset();
```

### Parameters
This endpoint does not have any parameters.


### Return type

void (empty response body)

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: Not defined


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | Сброс поставлен в очередь |  -  |
|**403** | Только у главного администратора |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhooksControllerUpdate**
> WebhookDto webhooksControllerUpdate(updateWebhookDto)


### Example

```typescript
import {
    InfoblockWebhooksApi,
    Configuration,
    UpdateWebhookDto
} from './api';

const configuration = new Configuration();
const apiInstance = new InfoblockWebhooksApi(configuration);

let id: number; // (default to undefined)
let updateWebhookDto: UpdateWebhookDto; //

const { status, data } = await apiInstance.webhooksControllerUpdate(
    id,
    updateWebhookDto
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **updateWebhookDto** | **UpdateWebhookDto**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**WebhookDto**

### Authorization

[JWT-auth](../README.md#JWT-auth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** |  |  -  |
|**403** | Только у главного администратора |  -  |
|**404** | Веб-хук не найден |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

