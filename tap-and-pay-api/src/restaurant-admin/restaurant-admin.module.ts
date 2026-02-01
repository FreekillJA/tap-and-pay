import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RestaurantTable } from './table.entity';
import { RestaurantStaff } from './restaurant-staff.entity';

import { RestaurantTablesController } from './restaurant-tables.controller';
import { RestaurantTablesService } from './restaurant-tables.service';

import { RestaurantStaffController } from './restaurant-staff.controller';
import { RestaurantStaffService } from './restaurant-staff.service';


import { WaiterCall } from './waiter-call.entity';
import { WaiterCallsService } from './waiter-calls.service';
import { WaiterCallsController } from './waiter-calls.controller';
import { WaiterCallsPublicController } from './waiter-calls.public.controller';

import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { PublicOrdersService } from './public-orders.service';
import { PublicOrdersController } from './public-orders.controller';

import { RestaurantOrdersController } from './restaurant-orders.controller';
import { RestaurantOrdersService } from './restaurant-orders.service';

import { PublicMenuController } from './public-menu.controller';
import { PublicMenuService } from './public-menu.service';

import { RestaurantMenuController } from './restaurant-menu.controller';
import { RestaurantMenuService } from './restaurant-menu.service';

import { PublicPaymentsController } from './public-payments.controller';
import { PublicPaymentsService } from './public-payments.service';


import { RestaurantKitchenController } from './restaurant-kitchen.controller';
import { RestaurantKitchenService } from './restaurant-kitchen.service';

import { RestaurantMeController } from './restaurant-me.controller';
import { RestaurantMenuFullController } from './restaurant-menu-full.controller';
import { RestaurantMenuFullService } from './restaurant-menu-full.service';

import { RestaurantDashboardController } from './restaurant-dashboard.controller';
import { RestaurantDashboardService } from './restaurant-dashboard.service';

import { WaiterCallsPublicService } from './waiter-calls.public.service';



@Module({
imports: [
  TypeOrmModule.forFeature([
    RestaurantTable, 
    RestaurantStaff, 
    WaiterCall, 
    Order, 
    OrderItem,
  
  ])],

controllers: [
  RestaurantTablesController,
  RestaurantStaffController,
  WaiterCallsController,
  WaiterCallsPublicController,
  PublicOrdersController,
  RestaurantOrdersController,
  PublicMenuController,
  RestaurantMenuController,
  PublicPaymentsController,
  RestaurantKitchenController,
  RestaurantMeController,
  RestaurantMenuFullController,
  RestaurantDashboardController,
  WaiterCallsPublicController,


],
providers: [
  RestaurantTablesService,
  RestaurantStaffService,
  WaiterCallsService,
  PublicOrdersService,
  RestaurantOrdersService,
  PublicMenuService,
  RestaurantMenuService,
  PublicPaymentsService,
  RestaurantKitchenService,
  RestaurantMenuFullService,
  RestaurantDashboardService,
  WaiterCallsPublicService,


],
  exports: [],
})
export class RestaurantAdminModule {}
