import { Type } from 'class-transformer';
import { Allow, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

/**
 * Параметры запросов внешнего API. В Swagger панели их нет: внешнее API
 * описывает своя спецификация (`openapi-spec.ts`), собранная из настроек списков.
 */

export class ExternalDomainQueryDto {
  /** Домен для мультидоменных свойств; без него — общие значения */
  @IsOptional()
  @IsString()
  @MaxLength(253)
  domain?: string;
}

/** Чтение записей: какие свойства отдать. */
export class ExternalShownQueryDto extends ExternalDomainQueryDto {
  /**
   * Коды свойств через запятую: в записи — только они; пустой — ни одного,
   * не задан — все. Какие коды есть, проверяет сервис
   */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  properties?: string;
}

export class ExternalItemQueryDto extends ExternalShownQueryDto {
  /** Какие привязки раскрыть: коды свойств через запятую. Какие коды есть, проверяет сервис */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  expand?: string;
}

export class ExternalFacetsQueryDto extends ExternalDomainQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  /**
   * `filter[код]=…` — Express разбирает скобки в объект. Проверяет его сервис:
   * какие коды есть, знают только настройки списка
   */
  @Allow()
  filter?: unknown;
}

export class ExternalItemsQueryDto extends ExternalFacetsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  /** Записей на странице — сколько угодно; без `page` и `pageSize` — все записи одним ответом */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  sort?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';

  /** Номер родителя или `root` — записи верхнего уровня */
  @IsOptional()
  @IsString()
  @MaxLength(32)
  parentId?: string;

  /** Как у записи: коды привязок через запятую */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  expand?: string;

  /** Как у записи: коды свойств через запятую. Отбор и сортировку не меняет */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  properties?: string;
}

export class PageByUrlQueryDto extends ExternalShownQueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  url: string;
}

export class DomainByHostQueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(253)
  host: string;
}
