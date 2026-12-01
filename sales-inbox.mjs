import {createHmac,timingSafeEqual} from 'node:crypto';

const stages = new Set(['new','interested','closed']);
const linkAgeMs = 7 * 24 * 60 * 60 * 1000;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function readLead(input) {
  const name = typeof input.name==='string' ? input.name.trim() : '';
  const phone = typeof input.phone==='string' ? input.phone.trim() : '';
  const notes = typeof input.notes==='string' ? input.notes.trim() : '';
  const followUp = input.follow_up || null;
  const stage = input.stage ?? 'new';
  if (!name || name.length>150 || phone.length>35 || !/^[\d+\s().-]*$/.test(phone) || notes.length>2000 || !stages.has(stage)) return null;
  if (followUp) {
    if (typeof followUp!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(followUp)) return null;
    const date=new Date(followUp);
    if (!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==followUp||followUp.startsWith('0000')) return null;
  }
  return {name,phone,notes,followUp,stage};
}

export function salesLinks(secret) {
  const signature=(businessId,payload)=>createHmac('sha256',secret)
    .update('sellora-sales-link:v1:'+businessId+':'+payload).digest('hex');
  return {
    create(businessId,leadId,productId,quantity){
      const payload=[leadId,productId,quantity,Date.now()+linkAgeMs].join('.');
      return payload+'.'+signature(businessId,payload);
    },
    read(businessId,token){
      if(typeof token!=='string'||token.length>170)return null;
      const [leadId,productId,quantity,expires,sig,...extra]=token.split('.');
      if(extra.length||!uuid.test(leadId)||!uuid.test(productId)||!/^[1-9]\d{0,3}$/.test(quantity)||Number(quantity)>1000||
        !/^\d{13}$/.test(expires)||Number(expires)<Date.now()||!/^[a-f0-9]{64}$/.test(sig))return null;
      const wanted=signature(businessId,[leadId,productId,quantity,expires].join('.'));
      return timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(wanted,'hex')) ? leadId : null;
    }
  };
}
