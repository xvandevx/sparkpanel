# DeliveryDto


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**webhookId** | **number** |  | [default to undefined]
**webhookName** | **string** |  | [default to undefined]
**key** | **string** |  | [default to undefined]
**event** | **string** |  | [default to undefined]
**summary** | **string** |  | [default to undefined]
**recordsCount** | **number** |  | [default to undefined]
**status** | **string** |  | [default to undefined]
**attempt** | **number** |  | [default to undefined]
**attemptsMax** | **number** |  | [default to undefined]
**nextAttemptAt** | **string** |  | [default to undefined]
**responseCode** | **number** |  | [default to undefined]
**responseText** | **string** |  | [default to undefined]
**durationMs** | **number** |  | [default to undefined]
**body** | **string** | Тело запроса — JSON, как ушёл | [default to undefined]
**requestHeaders** | **string** | Заголовки последней попытки — JSON | [default to undefined]
**sentAt** | **string** |  | [default to undefined]
**createdAt** | **string** |  | [default to undefined]

## Example

```typescript
import { DeliveryDto } from './api';

const instance: DeliveryDto = {
    id,
    webhookId,
    webhookName,
    key,
    event,
    summary,
    recordsCount,
    status,
    attempt,
    attemptsMax,
    nextAttemptAt,
    responseCode,
    responseText,
    durationMs,
    body,
    requestHeaders,
    sentAt,
    createdAt,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
