import { Module } from '@nestjs/common';
import { BookingRepository } from '../bookings/application/booking-repository.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { DrizzleReportRepository } from './adapters/drizzle-report-repository.js';
import { ReportsController } from './adapters/reports.controller.js';
import { ReportRepository } from './application/report-repository.port.js';
import { Reports } from './application/reports.js';

@Module({
  imports: [IdentityModule, BookingsModule],
  controllers: [ReportsController],
  providers: [
    { provide: ReportRepository, useClass: DrizzleReportRepository },
    {
      provide: Reports,
      useFactory: (bookings: BookingRepository, repository: ReportRepository) =>
        new Reports(bookings, repository),
      inject: [BookingRepository, ReportRepository],
    },
  ],
})
export class ReportsModule {}
