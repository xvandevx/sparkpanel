# WebhookDto


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**name** | **string** |  | [default to undefined]
**isActive** | **boolean** |  | [default to undefined]
**attempts** | **number** | Сколько раз отправить, пока сайт не ответит 2xx | [default to undefined]
**retryInterval** | **number** | Пауза между попытками, секунд | [default to undefined]
**lastDelivery** | [**WebhookLastDeliveryDto**](WebhookLastDeliveryDto.md) | Ещё не отправлялся — null | [default to undefined]
**createdAt** | **string** |  | [default to undefined]
**updatedAt** | **string** |  | [default to undefined]

## Example

```typescript
import { WebhookDto } from './api';

const instance: WebhookDto = {
    id,
    name,
    isActive,
    attempts,
    retryInterval,
    lastDelivery,
    createdAt,
    updatedAt,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
