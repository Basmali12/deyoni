'use strict';
// Inventory rules shared by the interface and its verification checks.
const InventoryData = {
  number(value){const text=String(value).trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/٫/g,'.');return text===''?NaN:Number(text);},
  photo(product){return (typeof window!=='undefined'&&window.Cloud?.enabled?Cloud.photo(product):'')||this.image(product.imageData)||this.url(product.imageUrl);},
  url(value){if(!value)return '';if(typeof value!=='string'||!/^https:\/\/[a-z0-9-]+\.convex\.cloud\/api\/storage\/[a-zA-Z0-9_-]+$/.test(value))throw Error('رابط صورة مو صالح.');return value;},
  image(value){if(value===undefined||value===null||value==='')return '';if(typeof value!=='string'||value.length>170000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('صورة المنتج مو صالحة أو حجمها كبير.');return value;},
  product(input,products,categories,id){
    const name=String(input.name||'').trim(),barcode=String(input.barcode||'').trim(),categoryId=String(input.categoryId||'');
    const cost=this.number(input.cost),price=this.number(input.price),quantity=this.number(input.quantity);
    if(!name)throw Error('اكتب اسم المنتج.');
    if(name.length>120)throw Error('اسم المنتج لازم ما يزيد عن ١٢٠ حرف.');
    if(!Number.isFinite(cost)||cost<0||cost>1e12)throw Error('اكتب سعر شراء مضبوط من صفر إلى تريليون بالعملة اللي مختارها.');
    if(!Number.isFinite(price)||price<0||price>1e12)throw Error('اكتب سعر بيع مضبوط من صفر إلى تريليون بالعملة اللي مختارها.');
    if(!Number.isSafeInteger(quantity)||quantity<0||quantity>1e9)throw Error('العدد لازم يكون صحيح من صفر إلى مليار قطعة.');
    if(categoryId&&!categories.some(c=>c.id===categoryId))throw Error('التصنيف مو موجود. اختار تصنيفاً آخر.');
    if(barcode.length>100)throw Error('الباركود لازم ما يزيد عن ١٠٠ حرف.');
    if(barcode&&products.some(p=>p.id!==id&&p.barcode===barcode))throw Error('هالباركود مستخدم لمنتج ثاني.');
    return {name,barcode,categoryId,cost,price,quantity,imageData:this.image(input.imageData),...(input.imageUrl?{imageUrl:this.url(input.imageUrl),imageStorageId:String(input.imageStorageId||'')}:{})};
  },
  category(name,categories,id){name=String(name||'').trim().replace(/\s+/g,' ');if(!name)throw Error('اكتب اسم التصنيف.');if(name.length>60)throw Error('اسم التصنيف لازم ما يزيد عن ٦٠ حرف.');if(['الكل','بدون تصنيف'].includes(name))throw Error('هالاسم محجوز للنظام.');if(categories.some(c=>c.id!==id&&c.name.toLocaleLowerCase()===name.toLocaleLowerCase()))throw Error('يوجد تصنيف بهالاسم.');return name;},
  increase(quantity,value){const amount=this.number(value);if(!Number.isSafeInteger(amount)||amount<=0||amount>1e9||quantity+amount>1e9)throw Error('اكتب عدد صحيح أكبر من صفر. مجموع القطع لازم ما يزيد عن مليار.');return quantity+amount;},
  supply(product){const count=product.supplyCount===undefined?product.quantity:product.supplyCount;if(!Number.isSafeInteger(count)||count<0||count>1e12)throw Error('عداد المسواگ لازم يكون عدد صحيح من صفر إلى تريليون.');return count;},
  seedSupply(product,at){return {...product,supplyCount:this.supply(product),supplySince:product.supplySince||at};},
  receive(product,value,at){const amount=this.number(value),quantity=this.increase(product.quantity,value),current=this.seedSupply(product,at),supplyCount=this.supply({...current,supplyCount:current.supplyCount+amount});return {...current,quantity,supplyCount,updatedAt:at};},
  correctSupply(product,value,at){const count=this.number(value);return {...product,supplyCount:this.supply({...product,supplyCount:count}),supplySince:at,updatedAt:at};},
  stock(quantity){return quantity===0?'empty':quantity<=5?'low':'available';},
  filter(products,query,category){query=String(query||'').trim().toLocaleLowerCase();return products.filter(p=>(category==='all'||(category==='uncategorized'?!p.categoryId:p.categoryId===category))&&(!query||p.name.toLocaleLowerCase().includes(query)||p.barcode.toLocaleLowerCase().includes(query)));}
};

'use strict';
const Ledger = {
  customerCodes(customers,previous=[]){
    const next=structuredClone(customers),old=new Map(previous.filter(c=>c.customerCode!==undefined).map(c=>[c.id,c.customerCode])),used=new Set();
    for(const c of next){
      if(old.has(c.id)){if(c.customerCode!==undefined&&c.customerCode!==old.get(c.id))throw Error('رمز الزبون ثابت وما يتغيّر.');c.customerCode=old.get(c.id);}
      if(c.customerCode!==undefined){if(typeof c.customerCode!=='string'||!/^\d{3,4}$/.test(c.customerCode)||Number(c.customerCode)<100||used.has(c.customerCode))throw Error('رمز زبون مو صالح أو مكرر.');used.add(c.customerCode);}
    }
    for(const c of next.filter(c=>c.customerCode===undefined).sort((a,b)=>a.id.localeCompare(b.id))){
      if(used.size>=9900)throw Error('اكتملت الرموز المتاحة من 100 إلى 9999.');
      let hash=2166136261;for(const char of c.id)hash=Math.imul(hash^char.charCodeAt(0),16777619);
      let code=100+(hash>>>0)%9900;while(used.has(String(code)))code=code===9999?100:code+1;
      c.customerCode=String(code);used.add(c.customerCode);
    }
    return next;
  },
  cents(value){const n=InventoryData.number(value),result=Math.round(n*100);if(!Number.isFinite(n)||n<0||!Number.isSafeInteger(result))throw Error('اكتب مبلغ مضبوط، صفر أو أكثر.');return result;},
  add(a,b){const result=a+b;if(!Number.isSafeInteger(result))throw Error('المبلغ أكبر من الحد اللي يقبله النظام.');return result;},
  customerDelta(t){return ['credit_sale','opening_debt'].includes(t.type)?t.totalCents:t.type==='debt_payment'?-t.totalCents:['sale_void','sale_return'].includes(t.type)&&t.originalType==='credit_sale'?-t.totalCents:0;},
  balance(data,id){return data.transactions.filter(t=>t.customerId===id).reduce((sum,t)=>this.add(sum,this.customerDelta(t)),0);},
  debtDay(at){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at));return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');},
  openingDate(day,at){if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day+'T00:00:00Z'))||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day||!Number.isFinite(Date.parse(at))||day>this.debtDay(at))throw Error('اختار تاريخ دين صحيح، مو بالمستقبل.');return day;},
  openingDebt(data,{customerId,amount,debtDate,notes,id,at}){
    if(!id||data.transactions.some(t=>t.id===id))throw Error('هذا الدين القديم مسجّل من قبل.');
    const customer=data.customers.find(c=>c.id===customerId);if(!customer||customer.archived)throw Error('الزبون مو موجود أو محذوف.');
    const totalCents=this.cents(amount);if(totalCents<=0)throw Error('اكتب مبلغ دين أكبر من صفر.');
    this.openingDate(debtDate,at);this.add(this.balance(data,customerId),totalCents);
    const next=structuredClone(data);next.transactions.push({id,type:'opening_debt',at,debtDate,customerId,customerName:customer.name,totalCents,costCents:0,profitCents:0,lines:[],notes:String(notes||'').trim().slice(0,2000)});return next;
  },
  aging(data,customerId,now=new Date()){
    const nowMs=new Date(now).getTime(),today=this.debtDay(now),todayMs=Date.parse(today+'T00:00:00Z');
    const own=data.transactions.filter(t=>t.customerId===customerId&&Date.parse(t.at)<=nowMs),corrections=new Map();let paid=0,lastPaymentAt=null;
    for(const t of own){if(t.type==='debt_payment'){paid=this.add(paid,t.totalCents);if(!lastPaymentAt||Date.parse(t.at)>Date.parse(lastPaymentAt))lastPaymentAt=t.at;}if(['sale_return','sale_void'].includes(t.type)&&t.originalType==='credit_sale')corrections.set(t.originalId,this.add(corrections.get(t.originalId)||0,t.totalCents));}
    const lots=own.filter(t=>['credit_sale','opening_debt'].includes(t.type)).map(t=>({id:t.id,day:t.type==='opening_debt'?t.debtDate:this.debtDay(t.at),amount:Math.max(0,t.totalCents-(corrections.get(t.id)||0)),at:t.at})).sort((a,b)=>a.day.localeCompare(b.day)||a.at.localeCompare(b.at)||a.id.localeCompare(b.id));
    let overdueCents=0,oldestDate=null,ageDays=0;
    for(const lot of lots){const used=Math.min(paid,lot.amount);paid-=used;const remaining=lot.amount-used;if(!remaining)continue;const age=Math.max(0,Math.floor((todayMs-Date.parse(lot.day+'T00:00:00Z'))/86400000));if(!oldestDate){oldestDate=lot.day;ageDays=age;}if(age>=30)overdueCents=this.add(overdueCents,remaining);}
    return {overdueCents,oldestDate,ageDays,lastPaymentAt};
  },
  customer(input){const name=String(input.name||'').trim(),phone=String(input.phone||'').trim(),notes=String(input.notes||'').trim();if(!name)throw Error('اكتب اسم الزبون.');if(name.length>120||phone.length>40||notes.length>2000)throw Error('تأكد من طول اسم الزبون أو الهاتف أو الملاحظات.');return {name,phone,notes};},
  cartUnitPrice(item,product){const price=item.unitPriceCents===undefined?this.cents(product.price):item.unitPriceCents;if(!Number.isSafeInteger(price)||price<0||price>1e14)throw Error('سعر المفرد لازم يكون مبلغ مضبوط، صفر أو أكثر.');return price;},
  quote(data){if(!data.cart.length)throw Error('ضيف منتجات إلى السلة بالأول.');const seen=new Set();let totalCents=0,costCents=0;const lines=data.cart.map(item=>{const product=data.products.find(p=>p.id===item.productId);if(!product)throw Error('أحد منتجات السلة انحذف من المخزن. أزله من السلة.');if(seen.has(product.id))throw Error('توجد أسطر مكررة في السلة.');seen.add(product.id);if(!Number.isSafeInteger(item.quantity)||item.quantity<=0)throw Error('كمية مو صحيحة في السلة.');if(item.quantity>product.quantity)throw Error('العدد الموجود لا تكفي للمنتج: '+product.name);const unitPriceCents=this.cartUnitPrice(item,product),unitCostCents=this.cents(product.cost);const lineTotal=unitPriceCents*item.quantity,lineCost=unitCostCents*item.quantity;totalCents=this.add(totalCents,lineTotal);costCents=this.add(costCents,lineCost);return {productId:product.id,name:product.name,barcode:product.barcode||'',categoryId:product.categoryId||'',categoryName:data.categories?.find(c=>c.id===product.categoryId)?.name||'بدون تصنيف',quantity:item.quantity,unitPriceCents,unitCostCents,totalCents:lineTotal};});return {lines,totalCents,costCents};},
  signature(quote){return JSON.stringify(quote);},
  sale(data,{type,customerId,id,at,expected}){if(!['cash_sale','credit_sale'].includes(type))throw Error('نوع بيع مو صحيح.');if(data.transactions.some(t=>t.id===id))throw Error('هالفاتورة مسجلة مسبقاً.');const quote=this.quote(data);if(this.signature(quote)!==expected)throw Error('تغيّرت السلة أو الأسعار. أغلق النافذة وراجع الفاتورة وبعدين ارجع المحاولة.');const customer=customerId?data.customers.find(c=>c.id===customerId):null;if(customerId&&(!customer||customer.archived))throw Error('اختار زبون موجود حتى نربط الفاتورة بحسابه.');if(type==='credit_sale'&&(!customer||customer.archived))throw Error('اختار زبوناً مسجلاً لإتمام البيع بالدين.');if(customer&&type==='credit_sale')this.add(this.balance(data,customer.id),quote.totalCents);const next=structuredClone(data);for(const line of quote.lines)next.products.find(p=>p.id===line.productId).quantity-=line.quantity;next.transactions.push({id,type,at,customerId:customer?.id||null,customerName:customer?.name||'زبون نقدي',...quote,profitCents:quote.totalCents-quote.costCents});next.cart=[];return next;},
  payment(data,{customerId,amount,notes,id,at}){if(data.transactions.some(t=>t.id===id))throw Error('هذه الدفعة مسجلة مسبقاً.');const customer=data.customers.find(c=>c.id===customerId);if(!customer||customer.archived)throw Error('الزبون مو موجود أو محذوف.');const totalCents=this.cents(amount),balance=this.balance(data,customerId);if(totalCents<=0)throw Error('اكتب مبلغ تسديد أكبر من صفر.');if(totalCents>balance)throw Error('مبلغ التسديد أكبر من الدين الباقي.');const next=structuredClone(data);next.transactions.push({id,type:'debt_payment',at,customerId,customerName:customer.name,totalCents,notes:String(notes||'').trim().slice(0,2000)});return next;}
,
  invoiceState(data,invoice){
    const returned=invoice.lines.map(()=>0);let returnedCents=0,returnedCostCents=0;
    for(const t of data.transactions){if(t.type!=='sale_return'||t.originalId!==invoice.id)continue;for(const line of t.lines){if(!Number.isSafeInteger(line.lineIndex)||!invoice.lines[line.lineIndex])throw Error('سجل مرتجع مو صحيح.');returned[line.lineIndex]=this.add(returned[line.lineIndex],line.quantity);}returnedCents=this.add(returnedCents,t.totalCents);returnedCostCents=this.add(returnedCostCents,t.costCents);}
    const lines=invoice.lines.map((line,lineIndex)=>{const remaining=line.quantity-returned[lineIndex];if(remaining<0)throw Error('كمية المرتجعات تتجاوز أصل الفاتورة.');return {...line,lineIndex,returned:returned[lineIndex],remaining,retained:invoice.voidedAt?0:remaining};});
    const totalCents=invoice.voidedAt?0:invoice.totalCents-returnedCents,costCents=invoice.voidedAt?0:invoice.costCents-returnedCostCents;
    return {lines,returnedCents,returnedCostCents,totalCents,costCents,profitCents:totalCents-costCents,canReturn:!invoice.voidedAt&&lines.some(l=>l.remaining>0)};
  },
  returnRevision(data,invoiceId){return JSON.stringify(data.transactions.filter(t=>t.id===invoiceId||(['sale_return','sale_void'].includes(t.type)&&t.originalId===invoiceId)).map(t=>[t.id,t.voidedAt||'',t.totalCents]));},
  returnQuote(data,invoiceId,items){
    const invoice=data.transactions.find(t=>t.id===invoiceId);if(!invoice||!['cash_sale','credit_sale'].includes(invoice.type))throw Error('الفاتورة مو موجودة.');if(invoice.voidedAt)throw Error('لا يمكن إرجاع أصناف فاتورة ملغاة.');
    if(!Array.isArray(items)||!items.length)throw Error('اختار كمية واحدة على الأقل للإرجاع.');const current=this.invoiceState(data,invoice),seen=new Set(),lines=[];let totalCents=0,costCents=0;
    for(const item of items){const index=item.lineIndex;if(!Number.isSafeInteger(index)||!current.lines[index]||seen.has(index))throw Error('صنف مرتجع مو صحيح أو مكرر.');seen.add(index);const quantity=InventoryData.number(item.quantity);if(!Number.isSafeInteger(quantity)||quantity<0)throw Error('عدد القطع الراجعة لازم يكون صحيح، صفر أو أكثر.');const line=current.lines[index];if(quantity>line.remaining)throw Error('الكمية المطلوبة تتجاوز الباقي القابل للإرجاع للصنف: '+line.name);if(quantity===0)continue;
      const amount=quantity*line.unitPriceCents,cost=quantity*line.unitCostCents;totalCents=this.add(totalCents,amount);costCents=this.add(costCents,cost);const {returned,remaining,retained,...original}=line;lines.push({...original,quantity,totalCents:amount});}
    if(!lines.length)throw Error('اختار كمية واحدة على الأقل للإرجاع.');return {lines,totalCents,costCents,profitCents:totalCents-costCents};
  },
  restoreLines(data,lines){for(const line of lines){let product=data.products.find(p=>p.id===line.productId);if(!product){product={id:line.productId,name:line.name,categoryId:data.categories.some(c=>c.id===line.categoryId)?line.categoryId:'',barcode:data.products.some(p=>p.barcode&&p.barcode===line.barcode)?'':line.barcode||'',cost:line.unitCostCents/100,price:line.unitPriceCents/100,quantity:0};data.products.push(product);}const quantity=this.add(product.quantity,line.quantity);if(quantity>1e9)throw Error('القطع الراجعة راح تزيد المخزن أكثر من الحد المسموح.');product.quantity=quantity;}},
  returnItems(data,{invoiceId,items,id,at,notes,expected}){
    if(!id||data.transactions.some(t=>t.id===id))throw Error('هذا المرتجع مسجل مسبقاً.');if(expected!==undefined&&expected!==this.returnRevision(data,invoiceId))throw Error('تغيّرت مرتجعات الفاتورة. ارجع فتح نافذة الإرجاع وراجع الكميات.');
    const quote=this.returnQuote(data,invoiceId,items),invoice=data.transactions.find(t=>t.id===invoiceId);const latest=data.transactions.filter(t=>t.id===invoiceId||t.originalId===invoiceId).reduce((max,t)=>Math.max(max,Date.parse(t.at)),0);if(!Number.isFinite(Date.parse(at))||Date.parse(at)<latest)throw Error('تاريخ الإرجاع يسبق الفاتورة أو آخر حركة عليها. تأكد من ساعة الجهاز.');
    if(invoice.customerId)this.add(this.balance(data,invoice.customerId),-quote.totalCents);
    const next=structuredClone(data);this.restoreLines(next,quote.lines);next.transactions.push({id,type:'sale_return',originalId:invoice.id,originalType:invoice.type,at,customerId:invoice.customerId,customerName:invoice.customerName,notes:String(notes||'').trim().slice(0,2000),...quote});return next;
  },
  effectLines(data,t){if(t.type!=='sale_void')return t.lines||[];if(Array.isArray(t.lines))return t.lines;return data.transactions.find(i=>i.id===t.originalId)?.lines||[];},
  validateCorrections(data){
    const used=new Map(),closed=new Set(),latest=new Map();
    for(const t of data.transactions){if(!['sale_return','sale_void'].includes(t.type))continue;const invoice=data.transactions.find(i=>i.id===t.originalId);if(!invoice||!['cash_sale','credit_sale'].includes(invoice.type)||invoice.type!==t.originalType||invoice.customerId!==t.customerId||!Number.isFinite(Date.parse(t.at))||Date.parse(t.at)<Date.parse(invoice.at))throw Error('المرتجع أو الإلغاء مو مربوط بفاتورة صحيحة.');if(Date.parse(t.at)<(latest.get(invoice.id)||Date.parse(invoice.at)))throw Error('ترتيب تواريخ المرتجعات مو صحيح.');latest.set(invoice.id,Date.parse(t.at));if(closed.has(invoice.id))throw Error('توجد حركة إرجاع بعد إلغاء الفاتورة.');
      const returned=used.get(invoice.id)||invoice.lines.map(()=>0);let total=0,cost=0;const seen=new Set(),lines=this.effectLines(data,t);if(!lines.length)throw Error('سجل الإرجاع أو الإلغاء بدون أصناف.');
      for(let j=0;j<lines.length;j++){const l=lines[j],index=t.type==='sale_void'&&t.lines===undefined?j:l.lineIndex;const original=invoice.lines[index];if(!Number.isSafeInteger(index)||!original||seen.has(index)||!Number.isSafeInteger(l.quantity)||l.quantity<=0||l.productId!==original.productId||l.unitPriceCents!==original.unitPriceCents||l.unitCostCents!==original.unitCostCents||l.totalCents!==l.quantity*l.unitPriceCents)throw Error('منتجات المرتجع ما تطابق الفاتورة الأصلية.');seen.add(index);if(l.quantity>original.quantity-returned[index])throw Error('القطع الراجعة أكثر من عدد القطع بالفاتورة.');returned[index]+=l.quantity;total=this.add(total,l.totalCents);cost=this.add(cost,l.quantity*l.unitCostCents);}
      if(total!==t.totalCents||(t.type==='sale_return'&&(cost!==t.costCents||total-cost!==t.profitCents))||(t.costCents!==undefined&&cost!==t.costCents)||(t.profitCents!==undefined&&total-cost!==t.profitCents))throw Error('مبالغ المرتجع أو الإلغاء ما تتطابق.');
      if(t.type==='sale_void'){if(invoice.voidId!==t.id||invoice.voidedAt!==t.at||returned.some((n,i)=>n!==invoice.lines[i].quantity))throw Error('إلغاء الفاتورة مو كامل أو مبالغه ما تتطابق.');closed.add(invoice.id);}used.set(invoice.id,returned);
    }
    for(const invoice of data.transactions.filter(t=>t.voidedAt))if(!closed.has(invoice.id))throw Error('سجل إلغاء الفاتورة ما يتطابق.');
    return true;
  },
  cancel(data,{invoiceId,id,at,reason}){
    const invoice=data.transactions.find(t=>t.id===invoiceId);if(!invoice||!['cash_sale','credit_sale'].includes(invoice.type))throw Error('الفاتورة مو موجودة.');if(invoice.voidedAt)throw Error('هالفاتورة ملغاة مسبقاً.');if(!id||data.transactions.some(t=>t.id===id))throw Error('عملية الإلغاء مسجلة مسبقاً.');
    const current=this.invoiceState(data,invoice);if(!current.canReturn)throw Error('أُرجعت جميع أصناف هالفاتورة مسبقاً.');const quote=this.returnQuote(data,invoiceId,current.lines.map(l=>({lineIndex:l.lineIndex,quantity:l.remaining})));const latest=data.transactions.filter(t=>t.id===invoiceId||t.originalId===invoiceId).reduce((max,t)=>Math.max(max,Date.parse(t.at)),0);if(!Number.isFinite(Date.parse(at))||Date.parse(at)<latest)throw Error('تاريخ الإلغاء يسبق آخر حركة على الفاتورة.');
    const next=structuredClone(data);this.restoreLines(next,quote.lines);const original=next.transactions.find(t=>t.id===invoiceId);original.voidedAt=at;original.voidId=id;original.voidReason=String(reason||'').trim().slice(0,2000);next.transactions.push({id,type:'sale_void',originalType:invoice.type,originalId:invoice.id,at,customerId:invoice.customerId,customerName:invoice.customerName,...quote,notes:original.voidReason});return next;
  }
};

'use strict';
const BackupData={
  resetAccounts(data,at=new Date().toISOString()){
    const next=structuredClone(data),epoch=data.accountingEpoch??0;if(!Number.isSafeInteger(epoch)||epoch<0||epoch>=Number.MAX_SAFE_INTEGER||!Number.isFinite(Date.parse(at)))throw Error('بيانات التصفير مو صحيحة.');
    next.transactions=[];next.cart=[];next.drafts={};next.accountingEpoch=epoch+1;next.lastAccountResetAt=at;return next;
  },
  validate(raw){const source=raw?.format==='matjari-pos-backup'?raw.data:raw;if(raw?.format&&(raw.format!=='matjari-pos-backup'||raw.schemaVersion!==1))throw Error('هالنوع من النسخ الاحتياطية ما ينفتح بهالنسخة.');if(!source||source.version!==1)throw Error('نسخة البيانات ما تطابق هالإصدار.');const d=structuredClone(source);if(d.accountingEpoch!==undefined&&(!Number.isSafeInteger(d.accountingEpoch)||d.accountingEpoch<0))throw Error('نسخة الحسابات مو صحيحة.');if(d.lastAccountResetAt!==undefined&&(typeof d.lastAccountResetAt!=='string'||!Number.isFinite(Date.parse(d.lastAccountResetAt))))throw Error('تاريخ التصفير مو صحيح.');for(const k of ['products','categories','customers','transactions','cart'])if(!Array.isArray(d[k]))throw Error('ملف ناقص: '+k);if(!d.store||typeof d.store.name!=='string')throw Error('إعدادات المحل مو موجودة.');
    const str=(s,max=2000)=>typeof s==='string'&&s.length<=max;const idset=(arr)=>{const set=new Set();for(const x of arr){if(!x||!str(x.id,150)||!x.id||set.has(x.id))throw Error('معرّفات مكررة أو مو صحيحة.');set.add(x.id);}return set;};const cats=idset(d.categories),products=idset(d.products),customers=idset(d.customers),txs=idset(d.transactions);const cents=x=>Number.isSafeInteger(x)&&x>=0;
    for(const c of d.categories)if(!str(c.name,60)||!c.name.trim())throw Error('تصنيف مو صحيح.');for(const p of d.products){InventoryData.product(p,[],d.categories,p.id);InventoryData.supply(p);if(p.supplySince!==undefined&&(typeof p.supplySince!=='string'||!Number.isFinite(Date.parse(p.supplySince))))throw Error('تاريخ عداد المسواگ مو صحيح.');if(typeof p.cost!=='number'||typeof p.price!=='number'||typeof p.quantity!=='number')throw Error('قيم المنتج مو صحيحة.');if(!str(p.id,150)||!str(p.barcode||'',100))throw Error('باركود مو صحيح.');}const barcodes=d.products.map(p=>p.barcode).filter(Boolean);if(new Set(barcodes).size!==barcodes.length)throw Error('باركود مكرر في النسخة.');const customerCodes=new Set();for(const c of d.customers){Ledger.customer(c);if(c.archived!==undefined&&typeof c.archived!=='boolean')throw Error('حالة الزبون مو صحيحة.');if(c.customerCode!==undefined){if(typeof c.customerCode!=='string'||!/^\d{3,4}$/.test(c.customerCode)||Number(c.customerCode)<100||customerCodes.has(c.customerCode))throw Error('رمز زبون مو صالح أو مكرر.');customerCodes.add(c.customerCode);}}
    for(const t of d.transactions){if(!['cash_sale','credit_sale','debt_payment','opening_debt','sale_void','sale_return'].includes(t.type)||!Number.isFinite(Date.parse(t.at))||!cents(t.totalCents)||!str(t.customerName,120))throw Error('معاملة مو صحيحة.');if(t.customerId&&!customers.has(t.customerId))throw Error('معاملة مرتبطة بزبون مو موجود.');if(['credit_sale','debt_payment','opening_debt'].includes(t.type))if(!customers.has(t.customerId))throw Error('زبون المعاملة مفقود.');if(t.type==='opening_debt'){Ledger.openingDate(t.debtDate,t.at);if(t.totalCents<=0||t.costCents!==0||t.profitCents!==0||!Array.isArray(t.lines)||t.lines.length||!str(t.notes||''))throw Error('سجل الدين القديم مو صحيح.');}if(['cash_sale','credit_sale'].includes(t.type)){if(!Array.isArray(t.lines)||!t.lines.length)throw Error('فاتورة بدون أصناف.');let total=0,cost=0;for(const line of t.lines){if(!str(line.productId,150)||!str(line.name,120)||!Number.isSafeInteger(line.quantity)||line.quantity<=0||!cents(line.unitPriceCents)||!cents(line.unitCostCents)||line.totalCents!==line.unitPriceCents*line.quantity)throw Error('أصناف الفاتورة مو صحيحة.');total=Ledger.add(total,line.totalCents);cost=Ledger.add(cost,line.unitCostCents*line.quantity);}if(total!==t.totalCents||cost!==t.costCents||total-cost!==t.profitCents)throw Error('مبالغ الفاتورة ما تتطابق.');if(t.voidedAt&&!txs.has(t.voidId))throw Error('سجل إلغاء الفاتورة مفقود.');}}
    Ledger.validateCorrections(d);
    for(const item of d.cart){if(!products.has(item.productId)||!Number.isSafeInteger(item.quantity)||item.quantity<=0)throw Error('سلة مو صحيحة.');Ledger.cartUnitPrice(item,d.products.find(p=>p.id===item.productId));}if(new Set(d.cart.map(x=>x.productId)).size!==d.cart.length)throw Error('سلة مكررة.');if(!str(d.store.name,120)||!d.store.name.trim()||!str(d.store.contact||'',300)||!str(d.store.currencySymbol||'د.ع',12))throw Error('إعدادات متجر مو صحيحة.');if(d.store.accessPinHash!==undefined&&(typeof d.store.accessPinHash!=='string'||!/^([a-f0-9]{64})$/.test(d.store.accessPinHash)))throw Error('إعداد رمز العمليات مو صالح.');d.store={name:d.store.name,contact:d.store.contact||'',currency:'IQD',currencySymbol:d.store.currencySymbol||'د.ع',...(d.store.accessPinHash?{accessPinHash:d.store.accessPinHash}:{})};d.ui={search:'',category:'الكل',inventoryCategory:'all',inventorySearch:'',posCategory:'all',posSearch:'',customerSearch:'',reportPreset:'all',reportTab:'products'};d.drafts={};return d;
  }
};

export { InventoryData, Ledger, BackupData };
