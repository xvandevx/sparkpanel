import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RootOnlyGuard } from '../../../common/root-only.guard';
import { DeliveriesService } from './deliveries.service';
import {
  ClearDeliveriesDto,
  DeliveriesCountDto,
  DeliveriesPageDto,
  DeliveriesQueryDto,
  DeliveriesScopeDto,
  DeliveryDto,
} from './dto/delivery.dto';

/**
 * Вкладка «Доставки» раздела «Веб-хуки»: журнал всех хуков за сутки,
 * повтор и очистка. Только главному администратору — в телах и заголовках
 * доставок данные сайта и подписи.
 */
@ApiTags('infoblock-webhooks')
@ApiBearerAuth('JWT-auth')
@ApiForbiddenResponse({ description: 'Только у главного администратора' })
@UseGuards(RootOnlyGuard)
@Controller('infoblocks/webhooks/deliveries')
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @ApiOperation({
    summary: 'Доставки за сутки, новые сверху: по хуку, ошибки или проверки',
  })
  @ApiOkResponse({ type: DeliveriesPageDto })
  @Get()
  page(@Query() query: DeliveriesQueryDto) {
    return this.deliveriesService.page(query);
  }

  @ApiOperation({
    summary: 'Отправить доставку ещё раз: то же тело, попытки заново',
  })
  @ApiOkResponse({ type: DeliveryDto })
  @ApiNotFoundResponse({ description: 'Доставка не найдена' })
  @Post(':id(\\d+)/retry')
  retry(@Param('id', ParseIntPipe) id: number) {
    return this.deliveriesService.retry(id);
  }

  @ApiOperation({ summary: 'Отправить ещё раз все ошибки — хука или всех' })
  @ApiOkResponse({ type: DeliveriesCountDto })
  @Post('retry-errors')
  retryErrors(@Body() dto: DeliveriesScopeDto) {
    return this.deliveriesService.retryErrors(dto);
  }

  @ApiOperation({
    summary: 'Очистить доставки: ошибки или всё — хука или всех',
  })
  @ApiOkResponse({ type: DeliveriesCountDto })
  @Post('clear')
  clear(@Body() dto: ClearDeliveriesDto) {
    return this.deliveriesService.clear(dto);
  }
}
