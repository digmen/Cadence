import { Module } from '@nestjs/common';
import { PublisherController } from './publisher.controller';
import { PostsModule } from '../posts/posts.module';

@Module({
  imports: [PostsModule],
  controllers: [PublisherController],
})
export class GrpcModule {}
