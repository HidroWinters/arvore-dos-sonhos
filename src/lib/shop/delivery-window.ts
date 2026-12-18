import {chargeSeconds,type DeliveryMethod,type DeliveryQuote,type Window} from './commercial.ts';
import {campaignOrderLimit} from './campaign.ts';

const christmasDeliveryDate='2026-12-24';
const lastSaleDate='2026-12-25';
const oneDay=86_400_000;
export const deliveryMethods={
  standard:{label:'Frete padrão',days:5,shippingCents:0},
  express:{label:'Frete expresso',days:3,shippingCents:1500},
} as const;
export const purchasePromise=`Entrega em até ${deliveryMethods.standard.days} dias corridos após a confirmação do Pix`;
export type DeliveryPhase='standard'|'express'|'regular'|'off';

const brazilDateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
export const brazilDate=(date:Date)=>brazilDateFormat.format(date);
const dayAfter=(date:string,days:number)=>new Date(Date.parse(date+'T12:00:00Z')+days*oneDay).toISOString().slice(0,10);
const midnightAfter=(date:string)=>Date.parse(dayAfter(date,1)+'T00:00:00-03:00');
export const salesEnd=midnightAfter(lastSaleDate);
const lastChristmasPayment=(method:DeliveryMethod)=>dayAfter(christmasDeliveryDate,-deliveryMethods[method].days);
export const christmasCutoff=midnightAfter(lastChristmasPayment('standard'));
export const expressChristmasCutoff=midnightAfter(lastChristmasPayment('express'));

// Once the standard service can no longer arrive before Christmas, the express service takes its place at no cost.
const expressIsFree=(now:number)=>deliveryPhase(now)==='express';

export function kitHasFreeExpress(price:number,now=Date.now()) {
  return price<=campaignOrderLimit&&(price+deliveryMethods.express.shippingCents>campaignOrderLimit||expressIsFree(now));
}

export function deliveryFee(method:DeliveryMethod,freeExpress=false,now=Date.now()) {
  return method==='express'&&(freeExpress||expressIsFree(now))?0:deliveryMethods[method].shippingCents;
}

export const christmasPaymentCutoffDate=(method:DeliveryMethod)=>lastChristmasPayment(method).slice(5).split('-').reverse().join('/');
export const christmasPaymentCutoffLabel=(method:DeliveryMethod)=>`${christmasPaymentCutoffDate(method)} às 23h59 (Brasília)`;

export function christmasShippingCondition(freeExpress=false) {
  return `${freeExpress?'Expresso grátis':'Frete grátis'} para Pix confirmado até ${christmasPaymentCutoffLabel('express')}.`;
}

export function salesCalendar(now=new Date()) {
  return {closed:+now>=salesEnd,christmas:+now<christmasCutoff};
}

export function deliveryPhase(now=Date.now()):DeliveryPhase {
  if(now>=salesEnd)return 'off';
  if(now<christmasCutoff)return 'standard';
  return now<expressChristmasCutoff?'express':'regular';
}

export function deliveryWindow(now:Date,method:DeliveryMethod='standard',shippingCents:number=deliveryMethods[method].shippingCents):DeliveryQuote {
  const confirmedBy=brazilDate(now);
  const by=dayAfter(confirmedBy,deliveryMethods[method].days);
  const paymentBy=new Date(Math.min(midnightAfter(confirmedBy),salesEnd)).toISOString();
  return {from:by,by,christmas:by<=christmasDeliveryDate,paymentBy,method,shippingCents};
}

const shortDate=(date:string)=>date.slice(5).split('-').reverse().join('/');

export function arrivalPromise(now:Date,freeExpress=false):{short:string;full:string} {
  const {by,christmas}=deliveryWindow(now,freeExpress||expressIsFree(+now)?'express':'standard');
  return {short:'Chega até '+shortDate(by),full:`Pague hoje e receba até ${shortDate(by)}${christmas?', antes do Natal':''}`};
}

export function deliveryAfterAddress(quoted:Window,paidAt:string,savedAt:Date):Window {
  if(brazilDate(savedAt)<=brazilDate(new Date(paidAt)))return quoted;
  const {from,by,christmas}=deliveryWindow(savedAt,quoted.method??'standard');
  return {...quoted,from,by,christmas};
}

export function pixSeconds(created:string,paymentBy:string|undefined,now:Date,networkBudget=0) {
  const deadline=Math.min(Date.parse(created)+chargeSeconds*1000,paymentBy?Date.parse(paymentBy):salesEnd,salesEnd);
  return Math.max(0,Math.floor((deadline-+now)/1000)-networkBudget);
}
