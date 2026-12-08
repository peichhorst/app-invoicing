import type { Prisma } from '@prisma/client';
/** Expired payment holds do not block slots; collective participants reserve their own calendars too. */
export function hostReservationWhere(hostIds:string[],now=new Date()):Prisma.BookingWhereInput {
  return { AND:[
    {OR:[{userId:{in:hostIds}},{participants:{some:{userId:{in:hostIds}}}}]},
    {status:{notIn:['CANCELLED','CANCELED','cancelled','canceled','PAYMENT_EXPIRED','PAYMENT_REVIEW']}},
    {OR:[{status:{not:'PAYMENT_PENDING'}},{paymentExpiresAt:{gt:now}},{invoice:{is:{status:'PAID'}}}]},
  ] };
}
