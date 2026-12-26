/* Branch-level permissions for synthetic showroom only. Real access needs server authorization. */
export const DEMO_PERMISSIONS={
 sales:{orders:'عرض الطلبات',process:'قبول وتجهيز وتسليم الطلب',edit:'تعديل الطلبات',cancel:'إلغاء الطلبات',print:'طباعة الفواتير',contact:'الاتصال بالزبون',reports:'المبيعات والتقارير والتصدير',menu:'عرض الأصناف والأسعار',drivers:'إضافة وتعديل السائقين',ratings:'عرض التقييمات وسجل الإلغاء'},
 delivery:{orders:'عرض الطلبات المسندة',complete:'تأكيد التسليم',availability:'تغيير حالة التوفّر',contact:'الاتصال بالزبون',map:'فتح الخريطة وموقع الطلب',earnings:'عرض الأجور والمبالغ'}
};
export function demoAllowed(settings,branch,role,key){
 if(!Object.hasOwn(DEMO_PERMISSIONS[role]||{},key))return false;
 return settings?.permissions?.[branch]?.[role]?.[key]!==false;
}
