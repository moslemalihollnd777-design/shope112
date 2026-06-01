// ========================================================
// ZELVIX Complete Seller Profile - JavaScript Only
// ========================================================

document.addEventListener('DOMContentLoaded', function() {

    // ====== DOM Elements ======
    const form = document.getElementById('sellerProfileForm');
    const stripeConnectBtn = document.getElementById('stripeConnectBtn');
    const stripeStatus = document.getElementById('stripeStatus');
    const statusDot = document.querySelector('.status-dot');

    // ====== Check Auth State ======
    auth.onAuthStateChanged((user) => {
        if (!user) {
            // Not logged in, redirect to login
            window.location.href = '../auth/login.html';
            return;
        }

        // Load existing seller data if any
        loadSellerData(user.uid);
    });

    // ====== Load Existing Seller Data ======
    async function loadSellerData(uid) {
        try {
            const doc = await db.collection('sellers').doc(uid).get();
            if (doc.exists) {
                const data = doc.data();

                // Fill form fields
                if (data.storeName) document.getElementById('storeName').value = data.storeName;
                if (data.fullName) document.getElementById('fullName').value = data.fullName;
                if (data.phone) document.getElementById('phone').value = data.phone;
                if (data.address) document.getElementById('address').value = data.address;
                if (data.city) document.getElementById('city').value = data.city;
                if (data.postalCode) document.getElementById('postalCode').value = data.postalCode;

                // Update Stripe status
                if (data.stripeConnected) {
                    updateStripeStatus(true);
                }
            }
        } catch (error) {
            console.error('Error loading seller data:', error);
        }
    }

    // ====== Form Submit ======
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const user = auth.currentUser;
            if (!user) {
                Swal.fire({
                    icon: 'error',
                    title: 'خطأ',
                    text: 'يجب تسجيل الدخول أولاً!',
                    confirmButtonColor: '#d4af37'
                });
                return;
            }

            // Get form values
            const storeName = document.getElementById('storeName').value.trim();
            const fullName = document.getElementById('fullName').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const address = document.getElementById('address').value.trim();
            const city = document.getElementById('city').value.trim();
            const postalCode = document.getElementById('postalCode').value.trim();

            // Validation
            if (!storeName || !fullName || !phone || !address || !city || !postalCode) {
                Swal.fire({
                    icon: 'warning',
                    title: 'تنبيه',
                    text: 'يرجى ملء جميع الحقول المطلوبة!',
                    confirmButtonColor: '#d4af37'
                });
                return;
            }

            // Show loading
            const submitBtn = form.querySelector('.submit-btn-3d');
            const originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';

            try {
                // Save to Firestore
                await db.collection('sellers').doc(user.uid).set({
                    storeName: storeName,
                    fullName: fullName,
                    phone: phone,
                    address: address,
                    city: city,
                    postalCode: postalCode,
                    email: user.email,
                    uid: user.uid,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    stripeConnected: false,
                    totalSales: 0,
                    totalCommission: 0,
                    status: 'pending' // pending, approved, rejected
                });

                // Also update user role
                await db.collection('users').doc(user.uid).update({
                    storeName: storeName,
                    sellerProfileComplete: true
                });

                Swal.fire({
                    icon: 'success',
                    title: 'تم بنجاح!',
                    text: 'تم حفظ بيانات متجرك. سيتم مراجعة طلبك والموافقة عليه قريباً.',
                    confirmButtonColor: '#d4af37',
                    confirmButtonText: 'حسناً'
                }).then(() => {
                    window.location.href = 'seller.html';
                });

            } catch (error) {
                console.error('Error saving seller data:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'خطأ',
                    text: 'حدث خطأ أثناء الحفظ: ' + error.message,
                    confirmButtonColor: '#d4af37'
                });
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        });
    }

    // ====== Stripe Connect ======
    if (stripeConnectBtn) {
        stripeConnectBtn.addEventListener('click', async () => {
            const user = auth.currentUser;
            if (!user) {
                Swal.fire({
                    icon: 'error',
                    title: 'خطأ',
                    text: 'يجب تسجيل الدخول أولاً!',
                    confirmButtonColor: '#d4af37'
                });
                return;
            }

            // TODO: Implement Stripe Connect OAuth
            // For now, show coming soon
            Swal.fire({
                icon: 'info',
                title: 'قريباً',
                text: 'ربط حساب Stripe سيتم تفعيله قريباً!',
                confirmButtonColor: '#d4af37'
            });
        });
    }

    // ====== Update Stripe Status UI ======
    function updateStripeStatus(connected) {
        if (stripeStatus) {
            stripeStatus.textContent = connected ? 'مربوط' : 'غير مربوط';
        }
        if (statusDot) {
            statusDot.style.background = connected ? '#27ae60' : '#e74c3c';
        }
    }

});