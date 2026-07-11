import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { OAuthController } from './oauth.controller';
import { ConnectorRegistry } from './connectors/connector.registry';

@Module({
  controllers: [AccountsController, OAuthController],
  providers: [AccountsService, ConnectorRegistry],
  exports: [AccountsService, ConnectorRegistry],
})
export class AccountsModule {}
