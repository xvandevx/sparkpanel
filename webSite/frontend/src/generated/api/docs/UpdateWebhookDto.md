# UpdateWebhookDto


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**name** | **string** |  | [optional] [default to undefined]
**isActive** | **boolean** | Не прислали — у нового «да», у сохранённого прежнее | [optional] [default to undefined]
**attempts** | **number** | Попыток доставки, 1–20; 1 — без повторов | [optional] [default to undefined]
**retryInterval** | **number** | Пауза между попытками, секунд, 1–86400 | [optional] [default to undefined]

## Example

```typescript
import { UpdateWebhookDto } from './api';

const instance: UpdateWebhookDto = {
    name,
    isActive,
    attempts,
    retryInterval,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
