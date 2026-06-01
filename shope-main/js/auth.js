// ========================================================
// ZELVIX Auth - يستخدم Firebase من firebase-config.js
// ========================================================
// ملاحظة: auth و db معرفان في firebase-config.js

// ========================================================
// 1. التبديل بين التبويبات (لصفحات تسجيل الدخول والإنشاء)
// ========================================================
function showTab(type) {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const loginTabBtn = document.getElementById('loginTabBtn');
    const signupTabBtn = document.getElementById('signupTabBtn');

    if (loginForm && signupForm) {
        if (type === 'login') {
            loginForm.style.display = 'block';
            signupForm.style.display = 'none';
            if (loginTabBtn) loginTabBtn.classList.add('active');
            if (signupTabBtn) signupTabBtn.classList.remove('active');
        } else {
            loginForm.style.display = 'none';
            signupForm.style.display = 'block';
            if (loginTabBtn) loginTabBtn.classList.remove('active');
            if (signupTabBtn) signupTabBtn.classList.add('active');
        }
    }
}

// ========================================================
// 2. دالة إنشاء حساب جديد - تدعم النموذج القديم والجديد
// ========================================================
function handleSignup(e) {
    e.preventDefault();

    // محاولة قراءة العناصر من النموذج الجديد (ZELVIX)
    let email = document.getElementById('registerEmail');
    let pass = document.getElementById('registerPass');
    let name = document.getElementById('registerName');
    let roleRadio = document.querySelector('input[name="userType"]:checked');

    // إذا لم يوجد، نحاول النموذج القديم
    if (!email) email = document.getElementById('signupEmail');
    if (!pass) pass = document.getElementById('signupPass');
    if (!name) name = document.getElementById('userName');
    if (!roleRadio) roleRadio = document.querySelector('input[name="userRole"]:checked');

    const emailVal = email ? email.value.trim() : '';
    const passVal = pass ? pass.value : '';
    const nameVal = name ? name.value.trim() : '';
    const role = roleRadio ? roleRadio.value : 'customer';

    // التحقق من البيانات
    if (!emailVal || !passVal) {
        alert("يرجى إدخال البريد الإلكتروني وكلمة المرور!");
        return;
    }

    auth.createUserWithEmailAndPassword(emailVal, passVal)
    .then((userCredential) => {
        return db.collection("users").doc(userCredential.user.uid).set({
            uid: userCredential.user.uid,
            name: nameVal || emailVal.split('@')[0],
            email: emailVal,
            role: role,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    })
    .then(() => {
        alert("تم إنشاء الحساب بنجاح! 🎉");

        if (role === 'seller') {
            window.location.href = "../seller/complete-seller-profile.html";
        } else {
            window.location.href = "../index.html";
        }
    })
    .catch(err => {
        console.error("خطأ أثناء التسجيل:", err);
        alert("خطأ في التسجيل: " + err.message);
    });
}

// ربط النموذج الجديد (ZELVIX)
const registerFormElement = document.getElementById('registerForm');
if (registerFormElement) {
    registerFormElement.addEventListener('submit', handleSignup);
}

// ربط النموذج القديم (إن وجد)
const signupFormElement = document.getElementById('signupForm');
if (signupFormElement) {
    signupFormElement.addEventListener('submit', handleSignup);
}

// ========================================================
// 3. دالة تسجيل الدخول
// ========================================================
const loginFormElement = document.getElementById('loginForm');
if (loginFormElement) {
    loginFormElement.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('loginEmail').value.trim();
        const pass = document.getElementById('loginPass').value;

        auth.signInWithEmailAndPassword(email, pass)
        .then((userCredential) => {
            return db.collection("users").doc(userCredential.user.uid).get();
        })
        .then((doc) => {
            if (doc.exists) {
                const userData = doc.data();
                if (userData.role === 'seller') {
                    window.location.href = "../seller/seller.html";
                } else {
                    window.location.href = "../index.html";
                }
            } else {
                window.location.href = "../index.html";
            }
        })
        .catch(err => {
            console.error("خطأ أثناء الدخول:", err);
            alert("خطأ في بيانات الدخول: " + err.message);
        });
    });
}

// ========================================================
// 4. استعادة كلمة المرور
// ========================================================
function openResetModal() {
    const resetModal = document.getElementById('resetModal');
    if (resetModal) {
        resetModal.classList.add('active');
    }
}

function closeResetModal() {
    const resetModal = document.getElementById('resetModal');
    if (resetModal) {
        resetModal.classList.remove('active');
    }
}

function sendResetCode() {
    const email = document.getElementById('resetEmail').value.trim();
    if (email === "") {
        alert("يرجى إدخال البريد الإلكتروني أولاً!");
        return;
    }

    auth.sendPasswordResetEmail(email)
        .then(() => {
            alert("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني!");
            closeResetModal();
        })
        .catch((error) => {
            console.error("خطأ في استعادة كلمة السر:", error);
            alert("حدث خطأ: " + error.message);
        });
}

function bindAuthPageEvents() {
    const forgotLink = document.querySelector('.forgot-password');
    if (forgotLink) {
        forgotLink.addEventListener('click', (event) => {
            event.preventDefault();
            openResetModal();
        });
    }

    const resetCloseButton = document.getElementById('resetCloseButton');
    if (resetCloseButton) {
        resetCloseButton.addEventListener('click', closeResetModal);
    }

    const resetSendButton = document.getElementById('resetSendBtn');
    if (resetSendButton) {
        resetSendButton.addEventListener('click', sendResetCode);
    }
}

document.addEventListener('DOMContentLoaded', bindAuthPageEvents);