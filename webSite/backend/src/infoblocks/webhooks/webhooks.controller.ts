import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { RootOnlyGuard } from '../../common/root-only.guard';
import { historyAuthor } from '../history/history-author';
import {
  SaveWebhookDto,
  UpdateWebhookDto,
  WebhookDto,
} from './dto/webhook.dto';
import { WebhooksService } from './webhooks.service';

/** Номер хука — только цифры: рядом живут `deliveries`, `reset` и значения свойств. */
const ID = ':id(\\d+)';

/**
 * Веб-хуки — список редактора контента в «Настройках». Только главному
 * администратору, и на чтение тоже: хук уносит данные сайта на чужой адрес,
 * а секрет в карточке открыт. Адрес, секрет и подписка — значения свойств
 * списка, они правятся их маршрутом.
 */
@ApiTags('infoblock-webhooks')
@ApiBearerAuth('JWT-auth')
@ApiForbiddenResponse({ description: 'Только у главного администратора' })
@UseGuards(RootOnlyGuard)
@Controller('infoblocks/webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @ApiOperation({ summary: 'Веб-хуки, новые сверху' })
  @ApiOkResponse({ type: [WebhookDto] })
  @Get()
  findAll() {
    return this.webhooksService.findAll();
  }

  @ApiOperation({
    summary:
      'Добавить веб-хук; адрес и подписка — значениями свойств, секрет панель заведёт сама',
  })
  @ApiOkResponse({ type: WebhookDto })
  @ApiBadRequestResponse({ description: 'Не заполнено название' })
  @Post()
  create(@Req() req: Request, @Body() dto: SaveWebhookDto) {
    return this.webhooksService.create(req.user.id, dto, historyAuthor(req));
  }

  @ApiOperation({
    summary:
      'Поправить веб-хук: название, активность, попытки и паузу между ними',
  })
  @ApiOkResponse({ type: WebhookDto })
  @ApiNotFoundResponse({ description: 'Веб-хук не найден' })
  @Patch(ID)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateWebhookDto) {
    return this.webhooksService.update(id, dto);
  }

  @ApiOperation({ summary: 'Удалить веб-хук вместе с его доставками' })
  @ApiNoContentResponse({ description: 'Удалён' })
  @ApiNotFoundResponse({ description: 'Веб-хук не найден' })
  @HttpCode(204)
  @Delete(ID)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.webhooksService.remove(id);
  }

  @ApiOperation({
    summary: 'Сбросить кеш на всех сайтах: включённым хукам уйдёт `reset`',
  })
  @ApiNoContentResponse({ description: 'Сброс поставлен в очередь' })
  @HttpCode(204)
  @Post('reset')
  reset(): Promise<void> {
    return this.webhooksService.reset();
  }
}
