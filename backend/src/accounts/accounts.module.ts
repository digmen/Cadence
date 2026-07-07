import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { ConnectorRegistry } from './connectors/connector.registry';

@Module({
  controllers: [AccountsController],
  providers: [AccountsService, ConnectorRegistry],
  exports: [AccountsService, ConnectorRegistry],
})
export class AccountsModule {}
