// ========================================================
// ZELVIX Seller Dashboard JavaScript - Enhanced
// ========================================================

// ====== DOM Elements ======
const welcomeMsg = document.getElementById('welcome-msg');
const totalSalesEl = document.getElementById('totalSales');
const totalCommissionEl = document.getElementById('totalCommission');
const productForm = document.getElementById('productForm');
const uploadBox = document.getElementById('uploadBox');
const productImageInput = document.getElementById('productImage');
const imagePreview = document.getElementById('imagePreview');
const uploadIcon = document.getElementById('uploadIcon');
const uploadText = document.getElementById('uploadText');
const pPriceInput = document.getElementById('pPrice');
const calcValueEl = document.getElementById('calcValue');
const liveCommissionBox = document.getElementById('liveCommissionBox');
const submitBtn = document.getElementById('submitBtn');
const logoutLink = document.getElementById('logoutSellerLink');
const myProductsList = document.getElementById('my-products-list');
const earningsContent = document.getElementById('earnings-content');

// ====== Global Variables ======
let currentUser = null;
let sellerData = null;
let selectedImageFile = null;
let sellerProducts = [];

// ====== Auth State Listener ======
auth.onAuthStateChanged(async (user) => {
    if (!user) {
        window.location.href = '../auth/login.html';
        return;
    }

    // ✅ التحقق من نوع المستخدم
    try {
        const userDoc = await db.collection('users').doc(user.uid).get();
        if (!userDoc.exists) {
            window.location.href = '../index.html';
            return;
        }

        const userData = userDoc.data();

        // إذا كان المستخدم مشتري (buyer) → ارجعه للرئيسية
        if (userData.userType === 'buyer' || userData.role === 'customer') {
            Swal.fire({
                icon: 'error',
                title: 'غير مصرح',
                text: 'هذه الصفحة مخصصة للبائعين فقط!',
                confirmButtonColor: '#d4af37',
                confirmButtonText: 'العودة للرئيسية'
            }).then(() => {
                window.location.href = '../index.html';
            });
            return;
        }

        // إذا لم يكمل ملف البائع → ارجعه لإكمال الملف
        if (!userData.sellerProfileComplete) {
            window.location.href = 'complete-seller-profile.html';
            return;
        }

        currentUser = user;
        loadSellerData();

    } catch (error) {
        console.error('Error checking user role:', error);
        window.location.href = '../index.html';
    }
});

// ====== Load Seller Data ======
async function loadSellerData() {
    try {
        const doc = await db.collection('sellers').doc(currentUser.uid).get();

        if (doc.exists) {
            sellerData = doc.data();

            // ✅ عرض اسم المتجر إن وجد، وإلا البريد
            const displayName = sellerData.storeName || sellerData.name || currentUser.email;
            if (welcomeMsg) {
                welcomeMsg.textContent = `مرحباً بك، ${displayName}`;
            }

            // تحديث الإحصائيات من البيانات الفعلية
            await calculateRealStats();

            // تحميل منتجات البائع
            await loadMyProducts();

            // تحميل بيانات الأرباح
            await loadEarningsData();
        } else {
            // البائع لم يكمل ملفه بعد
            if (welcomeMsg) {
                welcomeMsg.textContent = `مرحباً بك، ${currentUser.email}`;
            }
        }
    } catch (error) {
        console.error('Error loading seller data:', error);
        if (welcomeMsg) {
            welcomeMsg.textContent = `مرحباً بك، ${currentUser.email}`;
        }
    }
}

// ====== Calculate Real Stats from Products ======
async function calculateRealStats() {
    if (!currentUser) return;

    try {
        const snapshot = await db.collection('products')
            .where('sellerId', '==', currentUser.uid)
            .get();

        let totalSales = 0;
        let productCount = 0;

        snapshot.forEach((doc) => {
            const product = doc.data();
            if (product.status === 'sold' && product.soldPrice) {
                totalSales += product.soldPrice;
                productCount++;
            }
        });

        const commission = totalSales * 0.04; // 4% commission
        const netEarnings = totalSales - commission;

        // تحديث UI
        if (totalSalesEl) {
            totalSalesEl.textContent = `€ ${totalSales.toFixed(2)}`;
        }
        if (totalCommissionEl) {
            totalCommissionEl.textContent = `€ ${commission.toFixed(2)}`;
        }

        // تحديث بيانات البائع في Firestore
        await db.collection('sellers').doc(currentUser.uid).update({
            totalSales: totalSales,
            totalCommission: commission,
            netEarnings: netEarnings,
            productsSold: productCount,
            lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
        });

    } catch (error) {
        console.error('Error calculating stats:', error);
    }
}

// ====== Update Stats Display ======
function updateStatsDisplay(data) {
    const sales = data.totalSales || 0;
    const commission = data.totalCommission || (sales * 0.04);
    const netEarnings = data.netEarnings || (sales - commission);

    if (totalSalesEl) {
        totalSalesEl.textContent = `€ ${sales.toFixed(2)}`;
    }
    if (totalCommissionEl) {
        totalCommissionEl.textContent = `€ ${commission.toFixed(2)}`;
    }
}

// ====== Image Upload ======
if (uploadBox && productImageInput) {
    uploadBox.addEventListener('click', () => {
        productImageInput.click();
    });

    productImageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            selectedImageFile = file;
            const reader = new FileReader();
            reader.onload = (event) => {
                imagePreview.src = event.target.result;
                imagePreview.classList.add('show');
                if (uploadIcon) uploadIcon.style.display = 'none';
                if (uploadText) uploadText.textContent = file.name;
            };
            reader.readAsDataURL(file);
        }
    });
}

// ====== Live Commission Calculation ======
if (pPriceInput) {
    pPriceInput.addEventListener('input', (e) => {
        const price = parseFloat(e.target.value) || 0;
        const commission = price * 0.04;
        const netPrice = price - commission;

        if (calcValueEl) {
            calcValueEl.textContent = commission.toFixed(2);
        }
        if (liveCommissionBox) {
            liveCommissionBox.style.display = price > 0 ? 'block' : 'none';
            liveCommissionBox.innerHTML = `
                سيتم خصم <strong>4%</strong> عمولة للموقع: <span id="calcValue">${commission.toFixed(2)}</span> €<br>
                <small style="color: #27ae60;">صافي ربحك: € ${netPrice.toFixed(2)}</small>
            `;
        }
    });
}

// ====== Add Product ======
if (productForm) {
    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!currentUser) {
            Swal.fire({
                icon: 'error',
                title: 'خطأ',
                text: 'يجب تسجيل الدخول أولاً!',
                confirmButtonColor: '#d4af37'
            });
            return;
        }

        const name = document.getElementById('pName').value.trim();
        const description = document.getElementById('productDescription').value.trim();
        const category = document.getElementById('productCategory').value;
        const price = parseFloat(document.getElementById('pPrice').value);

        if (!name || !description || !category || !price) {
            Swal.fire({
                icon: 'warning',
                title: 'تنبيه',
                text: 'يرجى ملء جميع الحقول المطلوبة!',
                confirmButtonColor: '#d4af37'
            });
            return;
        }

        if (!selectedImageFile) {
            Swal.fire({
                icon: 'warning',
                title: 'تنبيه',
                text: 'يرجى اختيار صورة للمنتج!',
                confirmButtonColor: '#d4af37'
            });
            return;
        }

        // Show loading
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري النشر...';
        }

        try {
            // Calculate commission
            const commission = price * 0.04;
            const netPrice = price - commission;

            // Upload image to base64
            const reader = new FileReader();
            const imageUrl = await new Promise((resolve) => {
                reader.onload = (e) => resolve(e.target.result);
                reader.readAsDataURL(selectedImageFile);
            });

            // Add product to Firestore
            const productData = {
                name: name,
                description: description,
                category: category,
                price: price,
                commission: commission,
                netPrice: netPrice,
                image: imageUrl,
                sellerId: currentUser.uid,
                sellerName: sellerData?.storeName || sellerData?.name || currentUser.email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                status: 'active',
                views: 0,
                likes: 0
            };

            await db.collection('products').add(productData);

            // Reset form
            productForm.reset();
            imagePreview.classList.remove('show');
            if (uploadIcon) uploadIcon.style.display = 'block';
            if (uploadText) uploadText.textContent = 'اضغط هنا لرفع صورة';
            selectedImageFile = null;
            if (liveCommissionBox) liveCommissionBox.style.display = 'none';

            Swal.fire({
                icon: 'success',
                title: 'تم بنجاح!',
                text: 'تم نشر المنتج بنجاح! 🎉',
                confirmButtonColor: '#d4af37'
            });

            // Reload products
            await loadMyProducts();

        } catch (error) {
            console.error('Error adding product:', error);
            Swal.fire({
                icon: 'error',
                title: 'خطأ',
                text: 'حدث خطأ أثناء نشر المنتج: ' + error.message,
                confirmButtonColor: '#d4af37'
            });
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-upload"></i> نشر المنتج الآن';
            }
        }
    });
}

// ====== Load My Products ======
async function loadMyProducts() {
    if (!myProductsList || !currentUser) return;

    try {
        const snapshot = await db.collection('products')
            .where('sellerId', '==', currentUser.uid)
            .orderBy('createdAt', 'desc')
            .get();

        myProductsList.innerHTML = '';
        sellerProducts = [];

        if (snapshot.empty) {
            myProductsList.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: rgba(255,255,255,0.5);">
                    <i class="fas fa-box-open" style="font-size: 64px; margin-bottom: 20px; display: block; color: rgba(212,175,55,0.3);"></i>
                    <p style="font-size: 18px; margin-bottom: 10px;">لا توجد منتجات بعد</p>
                    <p style="font-size: 14px;">أضف منتجك الأول من قسم "إضافة منتج"</p>
                </div>
            `;
            return;
        }

        snapshot.forEach((doc) => {
            const product = doc.data();
            product.id = doc.id;
            sellerProducts.push(product);

            const productCard = document.createElement('div');
            productCard.className = 'product-card';

            const statusBadge = product.status === 'sold' 
                ? '<span style="position: absolute; top: 10px; right: 10px; background: #27ae60; color: white; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 700;">تم البيع</span>'
                : '<span style="position: absolute; top: 10px; right: 10px; background: #d4af37; color: #0a0e1a; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 700;">متاح</span>';

            productCard.style.position = 'relative';
            productCard.innerHTML = `
                ${statusBadge}
                <img src="${product.image || '../assets/logo.jpg'}" alt="${product.name}" style="width: 100%; height: 200px; object-fit: cover; border-bottom: 1px solid rgba(212, 175, 55, 0.1);">
                <div class="product-info" style="padding: 20px;">
                    <h4 style="font-size: 16px; color: #fff; margin-bottom: 8px;">${product.name}</h4>
                    <p class="price" style="font-size: 20px; font-weight: 800; color: #d4af37; margin-bottom: 10px;">€ ${product.price.toFixed(2)}</p>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(212, 175, 55, 0.1);">
                        <span style="color: rgba(255,255,255,0.5); font-size: 13px;">
                            <i class="fas fa-folder" style="color: #d4af37;"></i> ${getCategoryName(product.category)}
                        </span>
                        <span style="color: rgba(255,255,255,0.5); font-size: 13px;">
                            <i class="fas fa-eye" style="color: #d4af37;"></i> ${product.views || 0}
                        </span>
                    </div>
                    ${product.status === 'sold' ? `
                        <div style="margin-top: 10px; padding: 10px; background: rgba(39, 174, 96, 0.1); border-radius: 8px; border: 1px solid rgba(39, 174, 96, 0.3);">
                            <p style="color: #27ae60; font-size: 13px; font-weight: 700; margin: 0;">
                                <i class="fas fa-check-circle"></i> تم البيع بـ € ${product.soldPrice?.toFixed(2) || product.price.toFixed(2)}
                            </p>
                            <p style="color: rgba(255,255,255,0.6); font-size: 12px; margin: 5px 0 0 0;">
                                صافي الربح: € ${(product.soldPrice * 0.96).toFixed(2)} (بعد خصم 4%)
                            </p>
                        </div>
                    ` : ''}
                </div>
            `;
            myProductsList.appendChild(productCard);
        });

    } catch (error) {
        console.error('Error loading products:', error);
        myProductsList.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: rgba(255,255,255,0.5);">
                <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 15px; display: block; color: #e74c3c;"></i>
                <p>حدث خطأ أثناء تحميل المنتجات</p>
            </div>
        `;
    }
}

// ====== Load Earnings Data ======
async function loadEarningsData() {
    if (!earningsContent || !currentUser) return;

    try {
        const snapshot = await db.collection('products')
            .where('sellerId', '==', currentUser.uid)
            .where('status', '==', 'sold')
            .orderBy('soldAt', 'desc')
            .get();

        let totalSales = 0;
        let totalCommission = 0;
        let totalNetEarnings = 0;
        let soldProducts = [];

        snapshot.forEach((doc) => {
            const product = doc.data();
            const soldPrice = product.soldPrice || product.price;
            const commission = soldPrice * 0.04;
            const netEarning = soldPrice - commission;

            totalSales += soldPrice;
            totalCommission += commission;
            totalNetEarnings += netEarning;

            soldProducts.push({
                ...product,
                id: doc.id,
                commission: commission,
                netEarning: netEarning
            });
        });

        // Build earnings HTML
        let earningsHTML = `
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px;">
                <div style="background: rgba(15, 20, 35, 0.8); border: 1px solid rgba(212, 175, 55, 0.15); border-radius: 16px; padding: 25px; text-align: center;">
                    <i class="fas fa-shopping-cart" style="font-size: 32px; color: #d4af37; margin-bottom: 10px;"></i>
                    <h3 style="font-size: 14px; color: rgba(255,255,255,0.6); margin-bottom: 10px;">إجمالي المبيعات</h3>
                    <p style="font-size: 28px; font-weight: 800; color: #d4af37;">€ ${totalSales.toFixed(2)}</p>
                </div>
                <div style="background: rgba(15, 20, 35, 0.8); border: 1px solid rgba(212, 175, 55, 0.15); border-radius: 16px; padding: 25px; text-align: center;">
                    <i class="fas fa-percentage" style="font-size: 32px; color: #e74c3c; margin-bottom: 10px;"></i>
                    <h3 style="font-size: 14px; color: rgba(255,255,255,0.6); margin-bottom: 10px;">عمولة الموقع (4%)</h3>
                    <p style="font-size: 28px; font-weight: 800; color: #e74c3c;">€ ${totalCommission.toFixed(2)}</p>
                </div>
                <div style="background: rgba(15, 20, 35, 0.8); border: 1px solid rgba(212, 175, 55, 0.15); border-radius: 16px; padding: 25px; text-align: center;">
                    <i class="fas fa-wallet" style="font-size: 32px; color: #27ae60; margin-bottom: 10px;"></i>
                    <h3 style="font-size: 14px; color: rgba(255,255,255,0.6); margin-bottom: 10px;">صافي الأرباح</h3>
                    <p style="font-size: 28px; font-weight: 800; color: #27ae60;">€ ${totalNetEarnings.toFixed(2)}</p>
                </div>
            </div>
        `;

        if (soldProducts.length > 0) {
            earningsHTML += `
                <div style="background: rgba(15, 20, 35, 0.8); border: 1px solid rgba(212, 175, 55, 0.15); border-radius: 16px; padding: 25px;">
                    <h3 style="font-size: 20px; color: #fff; margin-bottom: 20px; display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-list" style="color: #d4af37;"></i> تفاصيل المبيعات
                    </h3>
                    <div style="overflow-x: auto;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="border-bottom: 2px solid rgba(212, 175, 55, 0.3);">
                                    <th style="padding: 15px; text-align: right; color: #d4af37; font-weight: 700;">المنتج</th>
                                    <th style="padding: 15px; text-align: center; color: #d4af37; font-weight: 700;">سعر البيع</th>
                                    <th style="padding: 15px; text-align: center; color: #d4af37; font-weight: 700;">العمولة (4%)</th>
                                    <th style="padding: 15px; text-align: center; color: #d4af37; font-weight: 700;">صافي الربح</th>
                                    <th style="padding: 15px; text-align: center; color: #d4af37; font-weight: 700;">تاريخ البيع</th>
                                </tr>
                            </thead>
                            <tbody>
            `;

            soldProducts.forEach((product, index) => {
                const soldDate = product.soldAt ? new Date(product.soldAt.toDate()).toLocaleDateString('ar-SA') : 'غير محدد';
                const rowStyle = index % 2 === 0 ? 'background: rgba(255,255,255,0.02);' : '';

                earningsHTML += `
                    <tr style="border-bottom: 1px solid rgba(212, 175, 55, 0.1); ${rowStyle}">
                        <td style="padding: 15px; color: #fff;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <img src="${product.image}" alt="${product.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px;">
                                <span>${product.name}</span>
                            </div>
                        </td>
                        <td style="padding: 15px; text-align: center; color: #d4af37; font-weight: 700;">€ ${(product.soldPrice || product.price).toFixed(2)}</td>
                        <td style="padding: 15px; text-align: center; color: #e74c3c; font-weight: 700;">€ ${product.commission.toFixed(2)}</td>
                        <td style="padding: 15px; text-align: center; color: #27ae60; font-weight: 700;">€ ${product.netEarning.toFixed(2)}</td>
                        <td style="padding: 15px; text-align: center; color: rgba(255,255,255,0.6);">${soldDate}</td>
                    </tr>
                `;
            });

            earningsHTML += `
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        } else {
            earningsHTML += `
                <div style="text-align: center; padding: 60px 20px; color: rgba(255,255,255,0.5);">
                    <i class="fas fa-chart-line" style="font-size: 64px; margin-bottom: 20px; display: block; color: rgba(212,175,55,0.3);"></i>
                    <p style="font-size: 18px; margin-bottom: 10px;">لا توجد مبيعات بعد</p>
                    <p style="font-size: 14px;">عندما يتم شراء منتجاتك، ستظهر هنا</p>
                </div>
            `;
        }

        earningsContent.innerHTML = earningsHTML;

    } catch (error) {
        console.error('Error loading earnings:', error);
        earningsContent.innerHTML = `
            <div style="text-align: center; padding: 40px; color: rgba(255,255,255,0.5);">
                <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 15px; display: block; color: #e74c3c;"></i>
                <p>حدث خطأ أثناء تحميل بيانات الأرباح</p>
            </div>
        `;
    }
}

// ====== Category Name Helper ======
function getCategoryName(category) {
    const categories = {
        'electronics': 'إلكترونيات',
        'clothes': 'ملابس',
        'shoes': 'أحذية',
        'accessories': 'إكسسوارات',
        'perfumes': 'عطورات',
        'phone-accessories': 'إكسسوارات هواتف'
    };
    return categories[category] || category;
}

// ====== Sidebar Navigation ======
document.querySelectorAll('.sidebar nav a[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();

        // Remove active from all links
        document.querySelectorAll('.sidebar nav a').forEach(l => l.classList.remove('active'));

        // Add active to clicked link
        link.classList.add('active');

        // Hide all sections
        document.querySelectorAll('.section-content').forEach(s => s.classList.remove('active'));

        // Show target section
        const targetId = link.getAttribute('data-section');
        const targetSection = document.getElementById(targetId);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Reload data when switching to earnings
        if (targetId === 'earnings-section') {
            loadEarningsData();
        }
        // Reload products when switching to products
        if (targetId === 'products-section') {
            loadMyProducts();
        }
    });
});

// ====== Logout ======
if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        auth.signOut().then(() => {
            window.location.href = '../auth/login.html';
        }).catch((error) => {
            console.error('Logout error:', error);
        });
    });
}

// ====== Initialize ======
document.addEventListener('DOMContentLoaded', () => {
    // Set default active section
    const defaultSection = document.getElementById('dashboard-section');
    if (defaultSection) {
        defaultSection.classList.add('active');
    }
});