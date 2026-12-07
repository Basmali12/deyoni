# روابط ديوني المستقلة

- الإدارة: https://cashier.iraqaistudio.com/merchant/
- الزبون: https://shop.iraqaistudio.com/customer/?shop=SHOP_ID

كل تطبيق على origin مستقل؛ ما يتشارك هوية التثبيت أو تخزين جلسة الدخول مع الثاني. رمز الزبون وGoogle للتاجر يبقون على نفس مشروع Convex وبيانات المحل الحالية. تسجيل الدخول مطلوب مرة على الدومين الجديد لأن جلسة GitHub Pages لا تنتقل بين الدومينات.

Cloudflare Worker باسم `deyoni-app-domains` مربوط فقط بالدومينين الفرعيين. مصدره المحفوظ `deploy/domain-worker.mjs`، ويعرض ملفات GitHub Pages العامة من مستودع `Basmali12/deyoni` دون مستودع ثان. لا يمرر Cookies أو Authorization أو رموز دخول الزبون إلى GitHub، ولا يرسل البيانات المالية عبره. تحديث ملفات التطبيق يُنشر بالطريقة المعتادة إلى GitHub Pages، ثم يظهر من الرابطين. تعديل الموزع نفسه يتطلب نشر مصدر Worker أيضًا.

الصفحة الرئيسية وversion.json وService Worker والـmanifest لا تستخدم تخزين Cloudflare المؤقت. ملفات التطبيق الأخرى تحتفظ بنظام version query الحالي. سجلات DNS السابقة للجذر وwww وstudio وscan لا تتغير.

Convex يسمح برجوع Google وDrive إلى cashier فقط إضافة إلى الروابط السابقة؛ manifest الزبون يسمح بعنوان shop الجديد مع الروابط السابقة. OAuth callbacks نفسها باقية على convex.site، فلا يتغير وصول Google Drive أو نطاقه.

عند الانتقال: افتح رابط الإدارة الجديد وسجل Google، وانسخ رابط الزبون من الإعدادات. ثبّت الزبون من رابط shop، مع أيقونته الخاصة. لا تمسح بيانات Chrome أو بيانات المحل. اختبار manifest لا يغني عن التأكد من التثبيت الفعلي على هاتف المستخدم.
