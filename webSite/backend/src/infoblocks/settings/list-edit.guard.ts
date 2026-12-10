import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Request } from 'express';
import { resolveInfoblock } from './infoblock-kinds';

/**
 * Чтение списка правом не ограничено: записи пользователей и ролей видят все.
 * Кроме закрытых (`isPrivate`) — их и читает только главный администратор.
 */
const READ_METHODS = ['GET', 'HEAD'];

/**
 * Правка списка из управления панелью (`isRootOnly`: пользователи, роли) —
 * его настроек, вкладок, свойств и значений записей — только у главного
 * администратора. Иначе любой пользователь назначил бы себе роль, поправив
 * значение свойства.
 *
 * Гард на весь контроллер, а не проверка в сервисах: правило одно на четыре
 * контроллера, а роль есть только в JWT — тащить её параметром через сервисы
 * незачем. Новый маршрут правки он закроет сам.
 */
@Injectable()
export class ListEditGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const isRead = READ_METHODS.includes(req.method);
    // У части маршрутов на чтение ключа списка нет (`link-targets`) — им проверять нечего
    if (isRead && !req.params.listKey) return true;

    const { isRootOnly, isPrivate } = resolveInfoblock(req.params.listKey);
    // Закрытый список (веб-хуки: секрет в карточке открыт) не читает никто, кроме root
    if (isPrivate && !req.user.isRoot) {
      throw new ForbiddenException('Этот список видит только главный администратор');
    }
    if (isRead) return true;

    if (isRootOnly && !req.user.isRoot) {
      throw new ForbiddenException('Этот список правит только главный администратор');
    }
    return true;
  }
}
