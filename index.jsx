import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  limit,
  serverTimestamp 
} from 'firebase/firestore';
import { 
  Calculator, 
  CreditCard, 
  CheckCircle, 
  AlertCircle, 
  ChevronRight, 
  Banknote, 
  ShieldCheck, 
  Clock, 
  Menu, 
  X,
  User,
  FileText,
  DollarSign,
  Zap,
  Cpu,
  Info,
  History,
  QrCode,
  FileCheck,
  Mail,
  Server,
  Lock,
  Loader2
} from 'lucide-react';

// --- Firebase Configuration ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('home'); // home, apply, dashboard
  const [isLoading, setIsLoading] = useState(true); // Global Loading State
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  // State สำหรับคำนวณสินเชื่อ
  const [loanAmount, setLoanAmount] = useState(2000);
  const [loanWeeks, setLoanWeeks] = useState(4);
  const [weeklyPayment, setWeeklyPayment] = useState(0);

  // State สำหรับ Modal
  const [activeModal, setActiveModal] = useState(null);

  // State ข้อมูลจริงจาก Database
  const [applicationData, setApplicationData] = useState(null); 
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    idCard: '',
    salary: '',
    phone: ''
  });

  // --- Initial App Load ---
  useEffect(() => {
    // จำลองการโหลดระบบตอนเปิดแอพครั้งแรก
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // --- Navigation Helper ---
  // ฟังก์ชันสำหรับเปลี่ยนหน้าพร้อมแสดงหน้าโหลด
  const navigateTo = (newView) => {
    if (newView === view) return;
    
    setIsLoading(true); // เปิดหน้าโหลด
    setIsMenuOpen(false); // ปิดเมนูมือถือ (ถ้าเปิดอยู่)
    
    setTimeout(() => {
      setView(newView);
      window.scrollTo(0, 0);
      setIsLoading(false); // ปิดหน้าโหลดหลังจากผ่านไป 1 วินาที
    }, 800);
  };

  // --- Authentication & Data Listening ---
  useEffect(() => {
    const initAuth = async () => {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            await signInWithCustomToken(auth, __initial_auth_token);
        } else {
            await signInAnonymously(auth);
        }
    };
    initAuth();

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribeAuth();
  }, []);

  // 2. Listen to User's Application
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'artifacts', appId, 'users', user.uid, 'applications'),
      orderBy('createdAt', 'desc'),
      limit(1)
    );

    const unsubscribeDB = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        setApplicationData(snapshot.docs[0].data());
      } else {
        setApplicationData(null);
      }
    }, (error) => {
      console.error("Error fetching data:", error);
    });

    return () => unsubscribeDB();
  }, [user]);

  // --- Calculation Logic ---
  useEffect(() => {
    const interestRate = 0.15; 
    const totalInterest = loanAmount * interestRate * (loanWeeks / 52);
    const totalPay = loanAmount + totalInterest;
    const weekly = totalPay / loanWeeks;
    setWeeklyPayment(Math.ceil(weekly));
  }, [loanAmount, loanWeeks]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);
    
    const salary = Number(formData.salary);
    const maxLoan = salary * 5;
    const minSalaryReq = weeklyPayment * 2.5;
    
    let status = 'approved'; 
    let rejectReason = '';

    if (loanAmount > maxLoan) {
        status = 'rejected';
        rejectReason = 'วงเงินกู้สูงเกินสัดส่วนรายได้';
    } else if (salary < minSalaryReq * 4) { 
        status = 'rejected';
        rejectReason = 'รายได้ไม่เพียงพอต่อการผ่อนชำระ';
    }

    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'applications'), {
        ...formData,
        loanAmount,
        loanWeeks,
        weeklyPayment,
        status: 'pending', 
        finalStatus: status, 
        rejectReason,
        createdAt: serverTimestamp(),
        refId: `LD-${Math.floor(Math.random() * 1000000)}` 
      });

      // ใช้ navigateTo ไม่ได้เพราะต้องการ logic พิเศษที่นี่
      // แต่เราสามารถ set loading เองได้
      setIsLoading(true);
      setTimeout(() => {
          setView('dashboard');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setIsLoading(false);
      }, 1500); // โหลดนานหน่อยตอนส่งใบสมัคร

    } catch (error) {
      console.error("Error submitting application:", error);
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อระบบ");
      setIsSubmitting(false);
    } finally {
      // setIsSubmitting(false); // ย้ายไปทำใน timeout หรือหลังจากเปลี่ยนหน้าแล้ว
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', maximumFractionDigits: 0 }).format(amount);
  };

  const openModal = (modalName) => {
    setActiveModal(modalName);
    setIsMenuOpen(false);
  };

  const closeModal = () => {
    setActiveModal(null);
  };

  // --- Loading Component ---
  const LoadingScreen = () => (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center animate-in fade-in duration-300">
      <div className="relative w-24 h-24 mb-8">
        <div className="absolute inset-0 border-4 border-slate-800 rounded-full"></div>
        <div className="absolute inset-0 border-t-4 border-cyan-500 rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
             <Zap className="h-10 w-10 text-cyan-500 animate-pulse" />
        </div>
      </div>
      <h2 className="text-2xl font-bold text-white tracking-[0.2em] animate-pulse">LOADING SYSTEM</h2>
      <div className="flex items-center space-x-2 mt-4 text-cyan-500 font-mono text-xs">
          <Loader2 className="w-3 h-3 animate-spin" />
          <span>ESTABLISHING SECURE CONNECTION...</span>
      </div>
    </div>
  );

  // UI Components
  const Modal = ({ title, children, icon: Icon }) => (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" onClick={closeModal}></div>
      <div className="relative bg-slate-900 border border-cyan-500/30 rounded-lg shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
        <button onClick={closeModal} className="absolute top-4 right-4 text-slate-400 hover:text-white">
          <X className="w-6 h-6" />
        </button>
        <div className="flex items-center mb-4 text-cyan-400">
          {Icon && <Icon className="w-6 h-6 mr-2" />}
          <h3 className="text-xl font-bold uppercase tracking-wide">{title}</h3>
        </div>
        <div className="text-slate-300 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );

  const Navbar = () => (
    <nav className="bg-slate-900/95 backdrop-blur-md border-b border-cyan-900/50 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center cursor-pointer group" onClick={() => navigateTo('home')}>
            <div className="bg-gradient-to-r from-cyan-600 to-blue-600 p-2 rounded-lg mr-2 shadow-[0_0_15px_rgba(8,145,178,0.5)] group-hover:shadow-[0_0_25px_rgba(8,145,178,0.8)] transition-all">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <span className="font-bold text-xl text-white tracking-wider">CYBER<span className="text-cyan-400">LOAN</span></span>
          </div>
          
          <div className="hidden md:flex items-center space-x-8">
            <button onClick={() => navigateTo('home')} className={`text-slate-400 hover:text-cyan-400 font-medium tracking-wide transition-colors ${view === 'home' ? 'text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]' : ''}`}>หน้าหลัก</button>
            <button onClick={() => openModal('products')} className="text-slate-400 hover:text-cyan-400 font-medium tracking-wide transition-colors">ผลิตภัณฑ์</button>
            <button onClick={() => openModal('help')} className="text-slate-400 hover:text-cyan-400 font-medium tracking-wide transition-colors">ช่วยเหลือ</button>
            {applicationData ? (
               <button onClick={() => navigateTo('dashboard')} className="bg-slate-800 border border-green-500/50 text-green-400 px-4 py-2 rounded-lg font-medium flex items-center hover:bg-slate-700 transition-all shadow-[0_0_10px_rgba(34,197,94,0.2)]">
                 <User className="w-4 h-4 mr-2" /> บัญชีของฉัน
               </button>
            ) : (
              <button onClick={() => navigateTo('apply')} className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:from-cyan-500 hover:to-blue-500 transition-all transform hover:scale-105 shadow-[0_0_15px_rgba(8,145,178,0.4)] border border-cyan-400/30">
                สมัครสินเชื่อ
              </button>
            )}
          </div>

          <div className="md:hidden flex items-center">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-cyan-400 hover:text-white">
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-cyan-900/50 p-4 space-y-3 shadow-xl">
          <button onClick={() => navigateTo('home')} className="block w-full text-left py-2 font-medium text-slate-300">หน้าหลัก</button>
          <button onClick={() => openModal('products')} className="block w-full text-left py-2 font-medium text-slate-300">ผลิตภัณฑ์</button>
          <button onClick={() => openModal('help')} className="block w-full text-left py-2 font-medium text-slate-300">ช่วยเหลือ</button>
          {applicationData ? (
             <button onClick={() => navigateTo('dashboard')} className="block w-full text-left py-2 font-medium text-green-400">สถานะสินเชื่อ</button>
          ) : (
            <button onClick={() => navigateTo('apply')} className="block w-full text-left py-2 font-medium text-cyan-400">สมัครสินเชื่อ</button>
          )}
        </div>
      )}
    </nav>
  );

  const Hero = () => (
    <div className="bg-slate-950 relative overflow-hidden pb-16 pt-10 min-h-[90vh] flex flex-col justify-center">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
         <div className="absolute -top-20 -right-20 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl"></div>
         <div className="absolute top-40 -left-20 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl"></div>
         <div className="absolute bottom-0 left-1/2 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center px-4 py-1 rounded-sm border border-cyan-500/30 bg-cyan-950/30 text-cyan-400 text-xs font-bold tracking-[0.2em] uppercase mb-6 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-green-400 mr-2 animate-pulse"></span>
              ระบบออนไลน์ (Live System)
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-tight mb-6 tracking-tight">
              สินเชื่อดิจิทัล <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">อนุมัติจริง ด้วย AI</span>
            </h1>
            <p className="text-lg text-slate-400 mb-8 border-l-4 border-cyan-600 pl-4">
              ระบบวิเคราะห์เครดิตอัตโนมัติ เชื่อมต่อฐานข้อมูลจริง ปลอดภัยและรวดเร็ว
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button onClick={() => navigateTo('apply')} className="flex justify-center items-center bg-cyan-600 text-white px-8 py-4 rounded-sm font-bold text-lg hover:bg-cyan-500 transition shadow-[0_0_20px_rgba(6,182,212,0.4)] uppercase tracking-wider">
                <span className="flex items-center">ยื่นกู้ทันที <ChevronRight className="ml-2 h-5 w-5" /></span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900/90 backdrop-blur-xl rounded-lg border border-slate-700 p-8 shadow-2xl relative">
            <h3 className="text-2xl font-bold text-white mb-8 flex items-center tracking-wide">
              <Calculator className="mr-3 text-cyan-400" /> คำนวณสินเชื่อ
            </h3>
            
            <div className="space-y-8">
              <div>
                <div className="flex justify-between mb-3">
                  <label className="text-slate-400 font-medium text-xs uppercase tracking-widest">วงเงินที่ต้องการ</label>
                  <span className="text-cyan-400 font-bold text-xl font-mono">{formatCurrency(loanAmount)}</span>
                </div>
                <input 
                  type="range" 
                  min="2000" 
                  max="500000" 
                  step="1000" 
                  value={loanAmount} 
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>

              <div>
                <div className="flex justify-between mb-3">
                  <label className="text-slate-400 font-medium text-xs uppercase tracking-widest">ระยะเวลาผ่อนชำระ</label>
                  <span className="text-purple-400 font-bold text-xl font-mono">{loanWeeks} สัปดาห์</span>
                </div>
                <input 
                  type="range" 
                  min="2" 
                  max="52" 
                  step="1" 
                  value={loanWeeks} 
                  onChange={(e) => setLoanWeeks(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-6 mt-4">
                <p className="text-slate-400 text-xs mb-1 uppercase tracking-wider">ยอดผ่อนต่อสัปดาห์</p>
                <p className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 font-mono tracking-tight">
                    {formatCurrency(weeklyPayment)}
                </p>
              </div>

              <button onClick={() => navigateTo('apply')} className="w-full bg-slate-800 text-white py-4 rounded-sm font-bold text-lg hover:bg-slate-700 transition uppercase tracking-wider border border-slate-600">
                 <span className="relative z-10">ใช้วงเงินนี้</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const ApplyForm = () => (
    <div className="bg-slate-950 min-h-screen py-12 relative">
      <div className="max-w-2xl mx-auto px-4 relative z-10">
        <button onClick={() => navigateTo('home')} className="mb-6 text-slate-500 hover:text-cyan-400 flex items-center transition-colors font-mono text-sm">
          &lt; กลับหน้าหลัก
        </button>
        
        <div className="bg-slate-900 rounded-lg border border-slate-700 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 border-b border-slate-700 flex justify-between items-center">
             <div>
                <h2 className="text-2xl font-bold text-white flex items-center tracking-wide">
                <FileText className="mr-3 text-cyan-400" /> ข้อมูลการสมัคร
                </h2>
                <p className="text-slate-400 text-xs mt-1 uppercase tracking-widest font-mono">:: Secure Connection ::</p>
             </div>
             <Lock className="text-green-500 w-5 h-5" />
          </div>
          
          <form onSubmit={handleApply} className="p-8 space-y-8">
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-widest border-b border-slate-700 pb-2">รายละเอียด</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-400 mb-2 uppercase">วงเงิน</label>
                  <div className="bg-slate-950 border border-slate-700 p-3 rounded text-white font-mono font-bold">{formatCurrency(loanAmount)}</div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-400 mb-2 uppercase">ระยะเวลา</label>
                  <div className="bg-slate-950 border border-slate-700 p-3 rounded text-white font-mono font-bold">{loanWeeks} สัปดาห์</div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-widest border-b border-slate-700 pb-2">ข้อมูลผู้กู้</h3>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase">ชื่อ-นามสกุล</label>
                <input 
                  required
                  type="text" 
                  className="w-full p-3 bg-slate-800 border border-slate-600 rounded text-white outline-none focus:border-cyan-500 transition-all font-mono"
                  value={formData.fullName}
                  onChange={e => setFormData({...formData, fullName: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase">เลขบัตรประชาชน</label>
                <input 
                  required
                  type="text" 
                  maxLength="13"
                  className="w-full p-3 bg-slate-800 border border-slate-600 rounded text-white outline-none focus:border-cyan-500 transition-all font-mono"
                  value={formData.idCard}
                  onChange={e => setFormData({...formData, idCard: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2 uppercase">เบอร์โทรศัพท์</label>
                  <input 
                    required
                    type="tel" 
                    className="w-full p-3 bg-slate-800 border border-slate-600 rounded text-white outline-none focus:border-cyan-500 transition-all font-mono"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2 uppercase">รายได้ต่อเดือน</label>
                  <input 
                    required
                    type="number" 
                    className="w-full p-3 bg-slate-800 border border-slate-600 rounded text-white outline-none focus:border-cyan-500 transition-all font-mono"
                    value={formData.salary}
                    onChange={e => setFormData({...formData, salary: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <button disabled={isSubmitting} type="submit" className="w-full bg-cyan-600 text-white py-4 rounded font-bold text-lg hover:bg-cyan-500 transition uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? 'กำลังบันทึกข้อมูล...' : 'ส่งใบสมัคร'}
            </button>
            <p className="text-center text-[10px] text-slate-600 font-mono">ข้อมูลจะถูกบันทึกในฐานข้อมูล Firestore อย่างปลอดภัย</p>
          </form>
        </div>
      </div>
    </div>
  );

  const Dashboard = () => {
    // คำนวณสถานะการแสดงผล:
    const [showRealStatus, setShowRealStatus] = useState(false);

    useEffect(() => {
        if(applicationData) {
            const now = new Date();
            const created = applicationData.createdAt?.toDate ? applicationData.createdAt.toDate() : new Date();
            const diff = now - created;
            if (diff > 4000) { // 4 วินาที
                setShowRealStatus(true);
            } else {
                const timer = setTimeout(() => setShowRealStatus(true), 4000 - diff);
                return () => clearTimeout(timer);
            }
        }
    }, [applicationData]);

    if (!applicationData) return null;

    const displayStatus = showRealStatus ? (applicationData.finalStatus || applicationData.status) : 'processing';
    const isApproved = displayStatus === 'approved';
    const isRejected = displayStatus === 'rejected';

    return (
      <div className="bg-slate-950 min-h-screen py-10 relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <h2 className="text-2xl font-bold text-white mb-6 uppercase tracking-wider flex items-center">
            <span className="w-1 h-8 bg-cyan-500 mr-4"></span>
            สถานะบัญชี
          </h2>
          
          {displayStatus === 'processing' || displayStatus === 'pending' ? (
            <div className="bg-slate-900 rounded-lg border border-slate-700 p-16 text-center shadow-xl">
               <div className="w-24 h-24 relative mx-auto mb-8">
                  <div className="absolute inset-0 border-4 border-slate-700 rounded-full"></div>
                  <div className="absolute inset-0 border-t-4 border-cyan-500 rounded-full animate-spin"></div>
                  <Server className="absolute inset-0 m-auto h-10 w-10 text-cyan-500 animate-pulse" />
               </div>
               <h3 className="text-2xl font-bold text-white mb-2 uppercase tracking-wide animate-pulse">กำลังประมวลผลข้อมูล...</h3>
               <p className="text-slate-400 font-mono text-sm">ระบบ AI กำลังตรวจสอบเครดิตบูโรและวิเคราะห์วงเงิน</p>
            </div>
          ) : isApproved ? (
            <div className="space-y-6">
              <div className="bg-slate-900 rounded-lg shadow-xl overflow-hidden border border-slate-700 relative group animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-green-400 to-emerald-600"></div>
                
                <div className="absolute top-0 right-0 p-3">
                   <div className="flex items-center space-x-2 bg-slate-950/80 px-3 py-1 rounded-full text-[10px] text-green-400 border border-green-900 shadow-sm backdrop-blur-sm">
                     <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                     <div className="flex items-center">อนุมัติแล้ว (Approved)</div>
                   </div>
                </div>
  
                <div className="p-8">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center space-x-3 mb-3">
                         <span className="text-slate-500 text-xs font-mono">ID: {applicationData.refId}</span>
                      </div>
                      <h3 className="text-4xl font-bold text-white mb-1 tracking-tight">อนุมัติวงเงิน</h3>
                      <p className="text-slate-400 text-sm">ระบบพร้อมโอนเงินเข้าบัญชี</p>
                    </div>
                    <div className="bg-green-500/10 p-4 rounded-full border border-green-500/30">
                      <CheckCircle className="h-8 w-8 text-green-400" />
                    </div>
                  </div>
  
                  <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className="bg-slate-950/50 p-4 rounded border border-slate-800">
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">วงเงิน</p>
                      <p className="text-lg font-bold text-white font-mono">{formatCurrency(applicationData.loanAmount)}</p>
                    </div>
                    <div className="bg-slate-950/50 p-4 rounded border border-slate-800">
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">ผ่อน/สัปดาห์</p>
                      <p className="text-lg font-bold text-cyan-400 font-mono">{formatCurrency(applicationData.weeklyPayment)}</p>
                    </div>
                    <div className="bg-slate-950/50 p-4 rounded border border-slate-800">
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">ดอกเบี้ย</p>
                      <p className="text-lg font-bold text-white font-mono">15%</p>
                    </div>
                    <div className="bg-slate-950/50 p-4 rounded border border-slate-800">
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">เวลา</p>
                      <p className="text-lg font-bold text-white font-mono">{applicationData.loanWeeks} สัปดาห์</p>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-950 px-8 py-4 border-t border-slate-800 flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-mono">โอนเข้า: พร้อมเพย์ {applicationData.phone}</span>
                  <button onClick={() => openModal('contract')} className="text-cyan-400 text-xs font-bold hover:text-cyan-300 uppercase tracking-wide flex items-center">
                    สัญญาอิเล็กทรอนิกส์ <ChevronRight className="w-3 h-3 ml-1" />
                  </button>
                </div>
              </div>

               {/* Payment Card */}
              <div className="bg-gradient-to-r from-blue-900/40 to-slate-900 rounded-lg shadow-lg p-1 border border-blue-500/30">
                 <div className="bg-slate-900/50 rounded p-8 backdrop-blur-sm h-full">
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h3 className="font-bold text-blue-300 text-sm uppercase tracking-widest mb-2">กำหนดชำระงวดถัดไป</h3>
                        <p className="text-3xl font-bold text-white font-mono">
                            {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('th-TH')}
                        </p>
                      </div>
                      <div className="p-3 bg-blue-500/10 rounded-full border border-blue-400/20">
                        <DollarSign className="h-8 w-8 text-blue-400" />
                      </div>
                    </div>
                    <div className="flex space-x-4">
                      <button onClick={() => openModal('payment')} className="bg-white text-slate-900 px-6 py-3 rounded font-bold hover:bg-cyan-50 transition shadow-lg uppercase text-sm tracking-wider">
                        ชำระเงิน
                      </button>
                    </div>
                 </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 rounded-lg border border-red-900/50 p-8 text-center shadow-xl">
               <div className="bg-red-500/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                   <X className="w-10 h-10 text-red-500" />
               </div>
               <h3 className="text-2xl font-bold text-white mb-2">ไม่ผ่านการอนุมัติ</h3>
               <p className="text-slate-400 mb-6">{applicationData.rejectReason || 'คุณสมบัติไม่ผ่านเกณฑ์การประเมินเบื้องต้น'}</p>
               <button onClick={() => {setApplicationData(null); navigateTo('apply');}} className="text-slate-500 hover:text-white underline text-sm">ยื่นเอกสารใหม่</button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 selection:bg-cyan-500 selection:text-black">
      {/* Global Loading Screen */}
      {isLoading && <LoadingScreen />}

      <Navbar />
      
      {view === 'home' && (
        <>
          <Hero />
          <div id="features" className="py-20 bg-slate-900">
             <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-3 gap-8">
                 {[
                    { icon: ShieldCheck, title: "Database จริง", desc: "ข้อมูลถูกจัดเก็บใน Cloud Firestore" },
                    { icon: Lock, title: "Auth จริง", desc: "ระบบยืนยันตัวตนแบบ Anonymous User" },
                    { icon: Cpu, title: "Logic จริง", desc: "คำนวณวงเงินจากฐานรายได้จริง" }
                 ].map((item, i) => (
                    <div key={i} className="p-6 bg-slate-950 rounded border border-slate-800 hover:border-cyan-500/50 transition">
                        <item.icon className="w-10 h-10 text-cyan-500 mb-4" />
                        <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                        <p className="text-slate-400 text-sm">{item.desc}</p>
                    </div>
                 ))}
             </div>
          </div>
        </>
      )}

      {view === 'apply' && <ApplyForm />}
      {view === 'dashboard' && <Dashboard />}

      <footer className="bg-black border-t border-slate-900 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
            <h3 className="text-2xl font-bold text-white mb-2">CYBERLOAN TH</h3>
            <p className="text-slate-500 text-sm mb-8">Financial Technology Solutions</p>
            <p className="text-slate-700 text-xs">Copyright © 2024. All rights reserved.</p>
        </div>
      </footer>

      {/* Modals */}
      {activeModal === 'products' && (
        <Modal title="ผลิตภัณฑ์" icon={Banknote}>
          <p>รายละเอียดผลิตภัณฑ์สินเชื่อต่างๆ...</p>
        </Modal>
      )}
      {activeModal === 'help' && (
        <Modal title="ช่วยเหลือ" icon={Info}>
           <p>ติดต่อ Support: 02-xxx-xxxx</p>
        </Modal>
      )}
      {activeModal === 'contract' && applicationData && (
        <Modal title="สัญญาเงินกู้" icon={FileCheck}>
           <div className="bg-white text-black p-4 rounded text-xs font-mono h-64 overflow-y-auto">
             <p className="font-bold mb-2 text-center">สัญญาเงินกู้อิเล็กทรอนิกส์</p>
             <p>เลขที่: {applicationData.refId}</p>
             <p>วันที่: {applicationData.createdAt?.toDate ? applicationData.createdAt.toDate().toLocaleDateString('th-TH') : '-'}</p>
             <p>ผู้กู้: {applicationData.fullName}</p>
             <p>จำนวนเงิน: {formatCurrency(applicationData.loanAmount)}</p>
             <hr className="my-2"/>
             <p className="text-justify">สัญญาฉบับนี้ทำขึ้นเพื่อเป็นหลักฐานว่าผู้กู้ได้ทำการขอสินเชื่อผ่านระบบ CYBERLOAN TH โดยยอมรับเงื่อนไขดอกเบี้ยและการชำระคืนตามที่ระบุในระบบ...</p>
           </div>
        </Modal>
      )}
      {activeModal === 'payment' && (
        <Modal title="ชำระเงิน" icon={QrCode}>
           <div className="text-center bg-white p-6 rounded flex flex-col items-center">
              <p className="text-slate-600 font-bold mb-2 text-sm">สแกน QR Code เพื่อชำระเงิน</p>
              
              <div className="bg-white p-2 rounded border border-slate-200 shadow-inner mb-4">
                {/* ใช้ promptpay.io เพื่อสร้าง QR Code (เบอร์ 0927105691) */}
                <img 
                  src={`https://promptpay.io/0927105691/${applicationData?.weeklyPayment || 0}.png`}
                  alt="PromptPay QR Code"
                  className="w-48 h-48 object-contain"
                />
              </div>

              <div className="w-full border-t border-slate-200 pt-3">
                <p className="text-slate-500 text-xs mb-1">ยอดที่ต้องชำระ</p>
                <p className="text-cyan-600 font-bold text-2xl">{formatCurrency(applicationData?.weeklyPayment || 0)}</p>
                <p className="text-slate-400 text-[10px] mt-2 font-mono">ผู้รับเงิน: บจก. ไซเบอร์โลน (092-710-5691)</p>
              </div>
           </div>
        </Modal>
      )}
    </div>
  );
}