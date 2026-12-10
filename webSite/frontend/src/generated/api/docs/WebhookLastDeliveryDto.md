# WebhookLastDeliveryDto


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**status** | **string** |  | [default to undefined]
**responseCode** | **number** | Код ответа; нет ответа — null | [default to undefined]
**recordsCount** | **number** | Сколько записей в доставке | [default to undefined]
**event** | **string** |  | [default to undefined]
**attempt** | **number** |  | [default to undefined]
**attemptsMax** | **number** |  | [default to undefined]
**nextAttemptAt** | **string** | Когда следующая попытка | [default to undefined]
**createdAt** | **string** | Когда доставку собрали | [default to undefined]

## Example

```typescript
import { WebhookLastDeliveryDto } from './api';

const instance: WebhookLastDeliveryDto = {
    status,
    responseCode,
    recordsCount,
    event,
    attempt,
    attemptsMax,
    nextAttemptAt,
    createdAt,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
