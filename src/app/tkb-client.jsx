'use client';

import { useEffect } from 'react';
import * as actions from '../actions';
import { scanTKBLocally } from './tkb-ocr';

const RAW_BODY_HTML = `

  <style>
    #seatClassCard { min-width:0; max-width:100%; padding:16px; }
    #seatClassCard button:disabled,#seatClassCard input:disabled { opacity:.5; cursor:not-allowed; }
    #seatClassCard .hidden { display:none!important; }
    #seatViewSwitch { display:flex; flex-wrap:wrap; gap:3px; padding:3px; background:#e9eff2; border-radius:10px; }
    #seatViewSwitch button { border:0; background:transparent; color:#526675; padding:7px 12px; border-radius:7px; font-size:12px; font-weight:700; cursor:pointer; }
    #seatViewSwitch button[aria-pressed=true] { background:#fff; color:#234e63; box-shadow:0 1px 3px #17384b18; }
    #seatingGridContainer { box-sizing:border-box; max-width:100%; width:100%; overflow:auto; max-height:75vh; max-height:75dvh; overscroll-behavior:contain; background:#f6f8fa; border:1px solid #dbe3e8; border-radius:12px; padding:12px; }
    #seatMap { display:flex; flex-direction:column; gap:10px; width:100%; min-width:var(--seat-map-min, 554px); font-family:Arial,"Segoe UI",sans-serif; }
    #seatDesk { order:0; background:#e4edf0; color:#234e63; border:1px solid #c3d5dc; border-radius:8px; padding:10px; font-size:12px; font-weight:700; text-align:center; letter-spacing:.05em; }
    #seatMap[data-view=teacher] #seatDesk { order:2; }
    #seatingPlan { order:1; display:grid; gap:8px; }
    #seatingPlan .seat-tile { min-width:0; min-height:100px; display:grid; grid-template-rows:25px minmax(36px,1fr) minmax(16px,auto); gap:3px; padding:7px 9px; background:#fff; border:1px solid #cbd5e1; border-radius:9px; box-sizing:border-box; }
    #seatingPlan .seat-tile.seat-empty { background:#edf1f4; border-color:#dbe2e8; }
    #seatingPlan .seat-top { display:flex; align-items:center; justify-content:space-between; gap:3px; min-width:0; }
    #seatingPlan .seat-group { background:#f1f5f7; border-radius:5px; padding:3px 7px; font-size:11px; font-weight:700; line-height:1.2; overflow-wrap:anywhere; }
    #seatingPlan .seat-pin { border:0; background:transparent; color:#a6b3bd; padding:4px 5px; font-size:12px; cursor:pointer; }
    #seatingPlan .seat-pin[aria-pressed=true],#seatingPlan .seat-pin-dot { color:#b88731; }
    #seatingPlan .seat-name { position:relative; display:flex; align-items:center; justify-content:center; text-align:center; padding:2px 3px; color:#172d3a; font-size:clamp(13px,1.15vw,16px); line-height:1.3; font-weight:700; overflow-wrap:anywhere; min-width:0; }
    #seatingPlan .seat-empty .seat-name { color:#8b9aa6; font-weight:400; }
    #seatingPlan .seat-name-edit { cursor:pointer; border-radius:5px; padding-right:15px; }
    #seatingPlan .seat-name-edit:hover,#seatingPlan .seat-name-edit:focus-within { background:#eaf2f6; outline:1px solid #93b4c4; }
    #seatingPlan .seat-name-edit .seat-chevron { position:absolute; right:2px; top:50%; transform:translateY(-50%); font-size:9px; color:#78919f; pointer-events:none; }
    #seatingPlan .seat-name-edit select { position:absolute; inset:0; width:100%; height:100%; opacity:0; cursor:pointer; font-size:16px; }
    #seatingPlan .seat-role { min-width:0; color:#b91c1c; font-size:11px; font-weight:600; line-height:1.25; text-align:right; overflow-wrap:anywhere; }
    #seatViewHint { color:#64748b; font-size:11px; line-height:1.4; }
    @media(max-width:640px) { #seatClassCard { padding:10px; } #seatingGridContainer { padding:8px; max-height:66vh; max-height:66dvh; } #seatingPlan .seat-tile { min-height:94px; padding:6px 7px; } #seatViewSwitch button { padding:7px 9px; } }

    #tab-tkb { min-width:0; }
    #tkbToolbar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:9px; padding:12px 14px; background:#fff; border:1px solid #dbe3ec; border-radius:16px; }
    #tkbToolbar h2 { font-size:16px; font-weight:800; color:#172b4d; margin:0; }
    #tkbTools { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
    #tkbTools button, #tkbTools input { min-height:34px; padding:6px 10px; font-size:12px; border-radius:9px; }
    #tkbTools button.hidden { display:none; }
    #tkbExportCard { min-width:0; padding:12px; }
    #tkbTableScroll { width:100%; overflow:auto; max-height:72vh; overscroll-behavior:contain; border:1px solid #dbe3ec; border-radius:10px; }
    #tkbMainTable { width:100%; min-width:610px; table-layout:fixed; border-collapse:separate; border-spacing:0; font-size:12px; }
    #tkbMainTable th { position:sticky; top:0; z-index:2; }
    #tkbMainTable th:first-child { width:84px; left:0; z-index:3; }
    #tkbMainTable th:not(:first-child) { min-width:0; }
    #tkbMainTable td { padding:2px; }
    #tkbMainTable td:first-child:not([colspan]) { width:84px; position:sticky; left:0; z-index:1; background:#f8fafc; font-size:10px; line-height:1.35; }
    #tkbMainTable .tkb-cell-editable { display:flex; flex-direction:column; justify-content:center; align-items:center; min-height:39px; padding:4px 2px; border-radius:6px; font-size:11px; line-height:1.3; overflow-wrap:anywhere; white-space:pre-wrap; outline:none; }
    #tkbMainTable .tkb-cell-editable[contenteditable=true]:focus { box-shadow:inset 0 0 0 2px #2563eb; background:#fff; color:#172b4d; }
    #tkbMainTable .tkb-cell-editable .sub-line-red { font-size:10px; }
    #tkbAIReviewModal { padding:8px; overflow:hidden; }
    #tkbAIReviewModal.hidden { display:none; }
    #tkbAIReviewModal:not(.hidden) { display:flex; align-items:center; justify-content:center; }
    #tkbReviewPanel { background:#fff; width:min(1500px,100%); height:min(850px,calc(100vh - 16px)); height:min(850px,calc(100dvh - 16px)); display:flex; flex-direction:column; overflow:hidden; border-radius:16px; color:#172b4d; }
    #tkbReviewHeader,#tkbReviewFooter { flex:none; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; padding:10px 12px; border-bottom:1px solid #e2e8f0; }
    #tkbReviewFooter { border-bottom:0; border-top:1px solid #e2e8f0; justify-content:flex-end; padding-bottom:max(10px,env(safe-area-inset-bottom)); }
    #tkbReviewPanel button { font-size:12px; padding:7px 10px; border-radius:8px; font-weight:700; border:1px solid #dbe3ec; }
    #tkbReviewPanel button:disabled { opacity:.45; cursor:not-allowed; }
    #tkbReviewPanel button.hidden,#tkbReviewPanel .hidden { display:none!important; }
    #tkbReviewBody { display:grid; grid-template-columns:minmax(0, .9fr) minmax(0,1.3fr); gap:10px; flex:1; min-height:0; padding:10px; overflow:auto; }
    #tkbReviewBody>section { min-width:0; min-height:0; display:flex; flex-direction:column; gap:7px; }
    #tkbReviewBody .tkb-review-scroll { flex:1; min-height:0; overflow:auto; border:1px solid #dbe3ec; border-radius:9px; background:#f8fafc; overscroll-behavior:contain; }
    #tkbSourceWrap { position:relative; width:100%; min-width:0; }
    #tkbAIOriginalImage { width:100%; height:auto; max-width:none; display:block; user-select:none; }
    #tkbSourceOverlay { position:absolute; inset:0; pointer-events:none; }
    .tkb-overlay-box { position:absolute; border:2px solid #2563eb; background:#2563eb18; box-sizing:border-box; }
    #tkbSourceWrap.tkb-picking { cursor:crosshair; }
    #tkbAIReviewTable { border-collapse:separate; border-spacing:0; width:100%; min-width:520px; table-layout:fixed; font-size:11px; }
    #tkbAIReviewTable th { position:sticky; top:0; z-index:2; background:#e9eff6; padding:7px 3px; border-bottom:1px solid #cbd5e1; }
    #tkbAIReviewTable th:first-child { width:49px; left:0; z-index:3; }
    #tkbAIReviewTable td { padding:2px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; }
    #tkbAIReviewTable .tkb-row-label { position:sticky; left:0; z-index:1; background:#f1f5f9; text-align:center; font-weight:700; }
    #tkbAIReviewTable textarea { width:100%; min-width:0; box-sizing:border-box; min-height:37px; resize:vertical; padding:4px; border:1px solid #dbe3ec; border-radius:6px; font-size:11px; line-height:1.25; background:white; }
    #tkbAIReviewTable textarea.tkb-flag { background:#fff3d5; border-color:#d97706; }
    #tkbAIReviewTable textarea.tkb-selected { outline:2px solid #2563eb; }
    #tkbAIReviewTable .tkb-session-label { background:#e9eff6; padding:4px 6px; font-weight:800; }
    #tkbReviewStatus { font-size:12px; line-height:1.4; }
    #tkbReviewStatus progress { width:100%; height:8px; accent-color:#2563eb; }
    #tkbAIWarnings { font-size:11px; max-height:58px; overflow:auto; color:#92400e; background:#fffbeb; border-radius:7px; padding:5px 8px; }
    #tkbSelectedCrop { max-width:100%; max-height:100px; object-fit:contain; background:#fff; border:1px solid #e2e8f0; }
    @media(max-width:767px) { #tkbToolbar { padding:9px; gap:6px; } #tkbTools { width:100%; } #tkbExportCard { padding:7px; } #tkbMainTable { min-width:575px; } #tkbReviewBody { display:flex; flex-direction:column; overflow:auto; } #tkbReviewBody>section { flex:none; } #tkbSourceScroll { height:28vh; height:28dvh; flex:none!important; } #tkbResultScroll { max-height:46vh; max-height:46dvh; flex:none!important; } #tkbReviewHeader,#tkbReviewFooter { padding:7px; } #tkbReviewPanel button { padding:6px 8px; } }

    #studentManagerCard { min-width: 0; padding: 12px; }
    #studentManagerScroll { width: 100%; max-width: 100%; overflow: auto; max-height: 64vh; max-height: 64dvh; overscroll-behavior: contain; }
    #studentManagerTable { width: 100%; min-width: 800px; border-collapse: separate; border-spacing: 0; font-size: 12px; }
    #studentManagerTable th { position: sticky; top: 0; z-index: 1; background: #19376d; color: white; text-align: left; }
    #studentManagerTable th, #studentManagerTable td { padding: 7px 8px; vertical-align: middle; }
    #studentManagerTable th:first-child, #studentManagerTable td:first-child { text-align: center; width: 52px; white-space: nowrap; }
    #studentManagerTable tbody tr { cursor: pointer; }
    #studentManagerTable tbody tr:hover { background: #eff6ff; }
    #studentManagerTable .student-name-button { display: block; width: 100%; text-align: left; padding: 0; border: 0; background: transparent; font-weight: 700; color: #1e3a8a; cursor: pointer; overflow-wrap: anywhere; }
    #studentManagerTable .student-name-button:hover { text-decoration: underline; }
    #studentManagerTable .student-name-button:focus-visible { outline: 2px solid #2563eb; outline-offset: 3px; }
    #studentManagerTable .student-sub { display: block; font-size: 11px; color: #64748b; font-weight: 500; margin-top: 1px; }
    #studentManagerTable .student-name-cell { min-width: 142px; }
    #studentManagerTable .student-team-cell { min-width: 55px; white-space: nowrap; }
    #studentManagerTable .student-role-cell { min-width: 92px; }
    #studentManagerTable .student-email-cell { max-width: 235px; overflow-wrap: anywhere; }
    #studentManagerTable .student-contact-cell { white-space: nowrap; }
    #studentManagerCard #searchStudentInput { width: 100%; max-width: 260px; }
    #editStudentModal { box-sizing: border-box; padding: 10px; overflow: hidden; overscroll-behavior: contain; }
    #editStudentModal.hidden { display: none; }
    #editStudentModal:not(.hidden) { display: flex; align-items: center; justify-content: center; }
    #editStudentPanel { box-sizing: border-box; width: 100%; max-width: 620px; max-height: calc(100vh - 20px); max-height: calc(100dvh - 20px); min-height: 0; display: flex; flex-direction: column; overflow: hidden; border-radius: 18px; background: #fff; }
    #editStudentHeader, #editStudentFooter { flex: 0 0 auto; padding: 10px 14px; background: white; }
    #editStudentHeader { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px solid #e2e8f0; }
    #editStudentFooter { display: flex; justify-content: flex-end; gap: 8px; border-top: 1px solid #e2e8f0; padding-bottom: max(10px, env(safe-area-inset-bottom)); }
    #editStudentBody { box-sizing: border-box; flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 12px 14px; display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 9px 12px; align-content: start; font-size: 12px; }
    #editStudentBody > div, #editStudentBody > label { min-width: 0; }
    #editStudentBody .student-full { grid-column: 1 / -1; }
    #editStudentBody label:not(.student-leader) { display: block; margin-bottom: 3px; line-height: 1.25; }
    #editStudentBody input:not([type=checkbox]), #editStudentBody select { box-sizing: border-box; width: 100%; min-width: 0; min-height: 36px; padding: 6px 9px; font-size: 13px; border-radius: 9px; }
    #editStudentBody .student-leader { display: flex; align-items: center; gap: 7px; align-self: end; min-height: 36px; padding: 6px 8px; border-radius: 9px; }
    #editStudentBody .student-leader input { flex: 0 0 auto; }
    #editStudentHeader button, #editStudentFooter button { min-height: 36px; }
    @media (max-width: 640px) {
      #studentManagerCard { padding: 9px; }
      #studentManagerTable th, #studentManagerTable td { padding: 6px; }
      #studentManagerTable .student-name-cell { min-width: 130px; }
      #studentManagerScroll { max-height: 58vh; max-height: 58dvh; }
      #editStudentModal { padding: 6px; }
      #editStudentPanel { max-height: calc(100vh - 12px); max-height: calc(100dvh - 12px); border-radius: 14px; }
      #editStudentHeader, #editStudentFooter { padding-left: 10px; padding-right: 10px; }
      #editStudentBody { padding: 9px 10px; gap: 8px; }
      #editStudentBody input:not([type=checkbox]), #editStudentBody select { font-size: 16px; min-height: 40px; }
      #editStudentFooter button { min-height: 42px; }
    }
    @media (max-width: 340px) {
      #editStudentBody { grid-template-columns: minmax(0,1fr); }
    }
  </style>
  <!-- 1. MÀN HÌNH ĐĂNG NHẬP (FULL MÀN HÌNH ẢNH LỚP) -->
  <div id="loginSection" class="min-h-screen flex items-center justify-center md:justify-end bg-[#0a192f] bg-cover bg-center bg-no-repeat px-4 sm:px-12 md:px-20 py-8 relative transition-all duration-500">
    <!-- Lớp phủ tối nhẹ để làm nổi bật ảnh tập thể và khung đăng nhập -->
    <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/40"></div>
    
    <div class="relative z-10 bg-white/85 backdrop-blur-md p-6 sm:p-8 rounded-3xl shadow-2xl w-full max-w-sm border border-white/50 text-center">
      <h2 id="loginBrandTitle" class="text-2xl sm:text-3xl font-black text-slate-900 mb-1 tracking-tight">MR Vy</h2>
      <p id="loginBrandSub" class="text-xs text-emerald-700 mb-6 font-extrabold uppercase tracking-widest">Hệ Thống Quản Lý</p>
      
      <div class="space-y-4 text-left">
        <div>
          <label class="block text-xs font-extrabold text-slate-700 uppercase mb-1">Tên đăng nhập / Mã HS</label>
          <input type="text" id="loginUsername" class="w-full p-3 text-base bg-white/90 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-semibold shadow-inner">
        </div>
        <div>
          <label class="block text-xs font-extrabold text-slate-700 uppercase mb-1">Mật khẩu</label>
          <input type="password" id="loginPassword" class="w-full p-3 text-base bg-white/90 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-semibold shadow-inner">
        </div>
        <button onclick="handleLogin()" id="btnLoginSubmit" class="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-lg shadow-emerald-600/40 transition text-base flex items-center justify-center gap-2">
          <i class="fa-solid fa-right-to-bracket"></i> Đăng Nhập
        </button>
      </div>
    </div>
  </div>

  <!-- 2. GIAO DIỆN CHÍNH (DASHBOARD) -->
  <div id="dashboardSection" class="hidden min-h-screen flex flex-col">
    
    <!-- TOPBAR THÔNG MINH -->
    <header class="bg-[#0a192f] text-white px-3 sm:px-6 py-2.5 sticky top-0 z-30 shadow-md">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-3">
          <img id="topbarAvatarImg" class="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover border-2 border-emerald-500 shadow" src="" alt="Logo">
          <div>
            <div id="topbarBrandTitle" class="font-extrabold text-sm sm:text-lg tracking-wide text-white leading-tight">MR Vy</div>
            <div id="topbarBrandSub" class="text-[9px] sm:text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Hệ thống quản lý</div>
          </div>
        </div>

        <div class="hidden md:flex items-center justify-center">
          <div class="bg-gradient-to-r from-blue-900/60 via-emerald-900/60 to-blue-900/60 border border-emerald-500/40 px-5 py-1.5 rounded-2xl shadow-inner text-center">
            <span id="topbarSloganText" class="font-black text-sm lg:text-base text-yellow-300 tracking-wider flex items-center gap-2">
              <i class="fa-solid fa-star text-amber-400 text-xs"></i> 10A4 - Đoàn Kết - Học Tốt <i class="fa-solid fa-star text-amber-400 text-xs"></i>
            </span>
          </div>
        </div>
        
        <div class="flex items-center gap-1.5 text-xs">
          <div class="hidden sm:flex items-center gap-1.5 bg-slate-800/80 text-emerald-400 px-3 py-1.5 rounded-xl border border-slate-700 font-semibold">
            <i class="fa-regular fa-calendar-check"></i> <span id="currentDateBadge">Hôm nay</span>
          </div>
          
          <div class="hidden sm:flex items-center gap-1.5 bg-slate-800/80 text-slate-200 px-3 py-1.5 rounded-xl border border-slate-700 font-bold">
            <i class="fa-solid fa-circle-user text-emerald-400"></i> <span id="userDisplayName" class="max-w-[140px] truncate">...</span>
          </div>

          <button onclick="openChangePassModal()" class="p-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition shadow flex items-center gap-1 font-bold" title="Đổi mật khẩu">
            <i class="fa-solid fa-key"></i> <span class="hidden lg:inline text-[11px]">Đổi MK</span>
          </button>

          <button onclick="loadData()" class="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition" title="Tải lại">
            <i class="fa-solid fa-arrows-rotate"></i>
          </button>
          <button onclick="handleLogout()" class="p-2 bg-red-600/80 hover:bg-red-600 text-white rounded-xl transition" title="Đăng xuất">
            <i class="fa-solid fa-power-off"></i>
          </button>
        </div>
      </div>

      <div class="flex md:hidden items-center justify-between mt-2 pt-1.5 border-t border-slate-800 text-[11px]">
        <div class="flex items-center gap-1 text-slate-200 font-bold truncate">
          <i class="fa-solid fa-circle-user text-emerald-400"></i> 
          <span id="userDisplayNameMobile" class="truncate max-w-[160px]">...</span> 
          <span id="userRoleBadgeMobile" class="text-[9px] bg-emerald-900 text-emerald-300 px-1 py-0.5 rounded uppercase font-extrabold ml-0.5">...</span>
        </div>
        <div class="text-emerald-400 font-semibold flex items-center gap-1">
          <i class="fa-regular fa-calendar-check"></i> <span id="currentDateBadgeMobile">Hôm nay</span>
        </div>
      </div>
    </header>

    <div class="md:hidden bg-[#0e2444] text-center py-1.5 px-3 border-b border-slate-800">
      <span id="mobileSloganText" class="font-extrabold text-xs text-yellow-300 tracking-wide">
        🌟 10A4 - Đoàn Kết - Học Tốt 🌟
      </span>
    </div>

    <div class="flex-1 flex overflow-hidden">
      <!-- SIDEBAR -->
      <aside id="sidebar" class="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col justify-between flex-shrink-0 z-40 fixed md:static inset-y-0 left-0 pt-16 md:pt-0 overflow-y-auto">
        <div class="p-4 space-y-1.5">
          <button onclick="switchTab('tkb')" id="nav-tkb" class="nav-btn w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold active-nav-btn">
            <i class="fa-solid fa-calendar-days text-lg text-emerald-600"></i> Lịch Dạy & TKB
          </button>
          <button onclick="switchTab('overview')" id="nav-overview" class="nav-btn w-full flex items-center justify-between px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold">
            <span class="flex items-center gap-3.5"><i class="fa-solid fa-list-check text-lg text-blue-600"></i> Tổng quan (Việc)</span>
            <span id="sidebarBadge" class="hidden w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
          </button>
          <button onclick="switchTab('bonus')" id="nav-bonus" class="nav-btn w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold">
            <i class="fa-solid fa-star text-lg text-amber-500"></i> Điểm cộng / trừ
          </button>
          <button onclick="switchTab('violation')" id="nav-violation" class="nav-btn w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold">
            <i class="fa-solid fa-triangle-exclamation text-lg text-red-500"></i> Vi phạm
          </button>
          <button onclick="switchTab('lucky')" id="nav-lucky" class="nav-btn w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold">
            <i class="fa-solid fa-dice text-lg text-purple-600"></i> Quay số & Sơ đồ
          </button>
          <button onclick="switchTab('fund')" id="nav-fund" class="nav-btn w-full flex items-center justify-between px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold">
            <span class="flex items-center gap-3.5"><i class="fa-solid fa-wallet text-lg text-indigo-600"></i> Quỹ lớp</span>
            <span id="sidebarFundBadge" class="hidden w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
          </button>

          <button onclick="switchTab('homeroom')" id="nav-homeroom" class="hidden nav-btn w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold"><i class="fa-solid fa-book-open text-lg text-emerald-700"></i> Sổ chủ nhiệm</button>
          <!-- TAB THÔNG TIN (CHỈ ADMIN) -->
          <button onclick="switchTab('thongtin')" id="nav-thongtin" class="hidden nav-btn w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl hover:bg-slate-50 text-slate-600 transition text-sm font-semibold">
            <i class="fa-solid fa-user-gear text-lg text-rose-600"></i> Thông Tin & Cài Đặt
          </button>
        </div>

        <div class="p-4 border-t border-slate-100 bg-slate-50/50">
          <div class="text-[11px] text-slate-400">Quyền hạn:</div>
          <div id="userRoleBadge" class="text-xs text-emerald-700 font-extrabold uppercase mt-0.5">...</div>
        </div>
      </aside>

      <!-- MAIN CONTENT -->
      <main class="flex-1 p-3 sm:p-5 md:p-6 overflow-y-auto max-w-6xl mx-auto w-full">

        <!-- ================= TAB: THÔNG TIN & CÀI ĐẶT ================= -->
        <div id="tab-thongtin" class="tab-content hidden space-y-6">
          <div class="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-4">
            <div class="flex items-center justify-between border-b pb-3">
              <h3 class="font-extrabold text-base sm:text-lg text-slate-800 flex items-center gap-2">
                <i class="fa-solid fa-palette text-rose-600"></i> Cấu Hình Giao Diện & Thương Hiệu
              </h3>
              <button onclick="saveBrandSettings()" id="btnSaveBrand" class="bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-md transition flex items-center gap-2">
                <i class="fa-solid fa-floppy-disk"></i> Lưu Cài Đặt Giao Diện
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div class="space-y-2 bg-slate-50 p-4 rounded-2xl border">
                <label class="block font-bold text-slate-700 uppercase"><i class="fa-solid fa-image mr-1"></i> Logo Góc Trái (Trên Thanh Menu)</label>
                <div class="flex items-center gap-4">
                  <img id="cfgLogoPreview" class="w-14 h-14 rounded-full object-cover border-2 border-emerald-500 shadow" src="" alt="Preview">
                  <div class="flex-1 space-y-2">
                    <input type="file" id="cfgLogoFile" accept="image/*" onchange="previewLogoFile(this)" class="w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100">
                    <input type="text" id="cfgLogoUrl" placeholder="Hoặc dán link ảnh trực tiếp..." class="w-full p-2 border rounded-xl bg-white outline-none">
                  </div>
                </div>
              </div>

              <div class="space-y-2 bg-slate-50 p-4 rounded-2xl border">
                <label class="block font-bold text-slate-700 uppercase"><i class="fa-solid fa-panorama mr-1 text-blue-600"></i> Ảnh Nền Toàn Màn Hình Lúc Đăng Nhập</label>
                <div class="flex items-center gap-4">
                  <img id="cfgLoginBgPreview" class="w-24 h-14 rounded-xl object-cover border-2 border-blue-500 shadow bg-slate-200" src="" alt="Background Preview">
                  <div class="flex-1 space-y-2">
                    <input type="file" id="cfgLoginBgFile" accept="image/*" onchange="previewLoginBgFile(this)" class="w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100">
                    <input type="text" id="cfgLoginBgUrl" placeholder="Hoặc dán link ảnh nền..." class="w-full p-2 border rounded-xl bg-white outline-none">
                  </div>
                </div>
              </div>

              <div class="space-y-3 bg-slate-50 p-4 rounded-2xl border">
                <div>
                  <label class="block font-bold text-slate-700 uppercase mb-1"><i class="fa-solid fa-signature mr-1"></i> Tên Thương Hiệu (Kế Logo)</label>
                  <input type="text" id="cfgBrandTitle" class="w-full p-2.5 border rounded-xl bg-white outline-none font-bold text-sm" placeholder="VD: MR Vy">
                </div>
                <div>
                  <label class="block font-bold text-slate-700 uppercase mb-1"><i class="fa-solid fa-tag mr-1"></i> Dòng Chữ Phụ Dưới Tên</label>
                  <input type="text" id="cfgBrandSub" class="w-full p-2.5 border rounded-xl bg-white outline-none font-semibold text-xs" placeholder="VD: Hệ thống quản lý">
                </div>
              </div>

              <div class="md:col-span-2 space-y-1 bg-slate-50 p-4 rounded-2xl border">
                <label class="block font-bold text-slate-700 uppercase mb-1"><i class="fa-solid fa-bullhorn mr-1"></i> Dòng Tiêu Đề Khẩu Hiệu Giữa Header</label>
                <input type="text" id="cfgHeaderSlogan" class="w-full p-2.5 border rounded-xl bg-white outline-none font-bold text-sm text-yellow-700" placeholder="VD: 10A4 - Đoàn Kết - Học Tốt">
              </div>
              <div class="md:col-span-2 space-y-1 bg-emerald-50/60 p-4 rounded-2xl border border-emerald-200">
                <label class="block font-bold text-emerald-800 uppercase mb-1"><i class="fa-solid fa-envelope mr-1"></i> Email Giáo Viên (Admin nhận thông báo)</label>
                <input type="email" id="cfgAdminEmail" class="w-full p-2.5 border rounded-xl bg-white outline-none font-mono font-bold text-sm text-emerald-700" placeholder="VD: vyphan@gmail.com">
              </div>
            </div>
          </div>

          <div id="studentManagerCard" class="bg-white rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 class="font-extrabold text-base sm:text-lg text-slate-800 flex items-center gap-2">
                  <i class="fa-solid fa-users-gear text-blue-600"></i> Quản Lý Thông Tin & Phân Quyền Học Sinh
                </h3>
                <p class="text-xs text-slate-400">Bấm tên học sinh để sửa. Tích ô để phân tổ.</p>
              </div>
              <div class="flex items-center gap-2">
                <input type="text" id="searchStudentInput" oninput="filterStudentTable()" placeholder="🔍 Tìm kiếm học sinh..." class="p-2 border rounded-xl text-xs bg-slate-50 outline-none w-full">
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-xs">
              <select id="groupFilter" onchange="filterStudentTable()" class="p-2 border rounded-xl bg-slate-50"><option value="all">Tất cả tổ</option><option value="">Chưa phân tổ</option><option value="1">Tổ 1</option><option value="2">Tổ 2</option><option value="3">Tổ 3</option><option value="4">Tổ 4</option><option value="5">Tổ 5</option><option value="6">Tổ 6</option><option value="7">Tổ 7</option><option value="8">Tổ 8</option><option value="9">Tổ 9</option><option value="10">Tổ 10</option><option value="11">Tổ 11</option><option value="12">Tổ 12</option></select>
              <select id="groupAssignValue" class="p-2 border rounded-xl bg-slate-50"><option value="">Chưa phân tổ</option><option value="1">Tổ 1</option><option value="2">Tổ 2</option><option value="3">Tổ 3</option><option value="4">Tổ 4</option><option value="5">Tổ 5</option><option value="6">Tổ 6</option><option value="7">Tổ 7</option><option value="8">Tổ 8</option><option value="9">Tổ 9</option><option value="10">Tổ 10</option><option value="11">Tổ 11</option><option value="12">Tổ 12</option></select>
              <button id="btnAssignGroups" onclick="assignSelectedGroups()" class="bg-blue-600 text-white font-bold px-3 py-2 rounded-xl">Phân tổ cho HS đã chọn</button>
              <span id="groupSummary" class="text-slate-500"></span>
            </div>
            <div class="text-[11px] text-slate-500">Cuộn ngang để xem thông tin liên hệ; cuộn dọc để xem thêm học sinh.</div>
            <div id="studentManagerScroll" class="rounded-xl border border-slate-200" tabindex="0" role="region" aria-label="Danh sách học sinh có thể cuộn">
              <table id="studentManagerTable" class="divide-y divide-slate-200 text-left">
                <thead class="font-bold uppercase text-[11px]">
                  <tr>
                    <th><input type="checkbox" id="groupSelectAll" onchange="selectGroupStudents(this.checked)" title="Chọn học sinh đang hiển thị"> STT</th>
                    <th>Họ tên / Mã HS</th>
                    <th>Tổ</th>
                    <th>Chức vụ</th>
                    <th>Giới tính / Ngày sinh</th>
                    <th>Điện thoại HS / PH</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody id="studentManagerTableBody" class="divide-y divide-slate-100"></tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ================= TAB: THỜI KHÓA BIỂU & GHI CHÚ ================= -->
        <div id="tab-tkb" class="tab-content space-y-4">
          <div id="tkbToolbar">
            <div><h2><i class="fa-solid fa-calendar-days text-emerald-600"></i> Thời khóa biểu</h2><div class="text-xs text-slate-500">Áp dụng từ <strong id="tkbEffectiveDateText" class="text-indigo-700">Chưa thiết lập</strong></div></div>
            <div id="tkbTools">
              <label for="tkbEffectiveDate" class="sr-only">Ngày hiệu lực</label><input type="date" id="tkbEffectiveDate" onchange="updateTKBEffectiveDate(this.value)" class="border border-slate-300 bg-white font-semibold" title="Ngày hiệu lực">
              <input type="file" id="tkbImageInput" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="handleScanTKBImage(this)">
              <button type="button" onclick="openPasteTKBModal()" id="btnPasteTKB" class="hidden bg-slate-100 text-slate-700 font-bold"><i class="fa-solid fa-paste"></i> Dán Excel</button>
              <button type="button" onclick="document.getElementById('tkbImageInput').click()" id="btnScanTKB" class="hidden bg-indigo-600 text-white font-bold"><i class="fa-solid fa-camera"></i> Quét ảnh</button>
              <button type="button" onclick="saveAllScheduleAndNotes(false)" id="btnSaveSchedule" class="hidden bg-emerald-600 text-white font-bold"><i class="fa-solid fa-floppy-disk"></i> Lưu TKB</button>
            </div>
          </div>

          <div id="tkbExportCard" class="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 class="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                <i class="fa-solid fa-clock text-amber-500"></i> Lịch học trong tuần
              </h3>
              <div class="flex items-center gap-3">
                <span class="hidden sm:inline text-[11px] text-slate-400 italic">Chữ dòng 2 hiển thị màu đỏ</span>
                <button type="button" onclick="exportTKBAndNotesImages()" id="btnExportTKBImg" class="bg-sky-600 hover:bg-sky-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs shadow-sm transition flex items-center gap-1.5">
                  <i class="fa-solid fa-camera"></i> Xuất ảnh
                </button>
              </div>
            </div>

            <div id="tkbTableScroll">
              <table id="tkbMainTable" class="w-full text-center text-xs">
                <thead id="tblFullTKBHead" class="bg-[#19376D] text-white font-bold uppercase sticky top-0 z-10">
                  <tr>
                    <th class="p-2.5 border border-slate-600 w-24 bg-[#19376D]">Ca / Giờ</th>
                    <th class="p-2.5 border border-slate-600 min-w-[95px]">Thứ 2</th>
                    <th class="p-2.5 border border-slate-600 min-w-[95px]">Thứ 3</th>
                    <th class="p-2.5 border border-slate-600 min-w-[95px]">Thứ 4</th>
                    <th class="p-2.5 border border-slate-600 min-w-[95px]">Thứ 5</th>
                    <th class="p-2.5 border border-slate-600 min-w-[95px]">Thứ 6</th>
                    <th class="p-2.5 border border-slate-600 min-w-[95px]">Thứ 7</th>
                  </tr>
                </thead>
                <tbody id="tblFullTKBBody"></tbody>
              </table>
            </div>
          </div>

          <div class="bg-white p-3 sm:p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <div class="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 class="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                <i class="fa-solid fa-note-sticky text-amber-500"></i> Ghi Chú và Công Việc
              </h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-3 border border-blue-100 p-3.5 rounded-2xl bg-blue-50/30">
                <div class="flex items-center justify-between border-b border-blue-200 pb-2">
                  <span class="font-bold text-blue-900 text-xs flex items-center gap-1.5 uppercase">
                    <i class="fa-solid fa-school text-blue-600"></i> Ở Trường
                  </span>
                  <button type="button" id="btnAddNoteTruong" onclick="addNoteRow('truong')" class="hidden bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded-xl text-xs shadow-sm transition flex items-center gap-1">
                    <i class="fa-solid fa-plus"></i> Thêm dòng
                  </button>
                </div>
                <div id="noteTruongList" class="space-y-2 max-h-[300px] overflow-y-auto pr-1"></div>
              </div>

              <div class="space-y-3 border border-purple-100 p-3.5 rounded-2xl bg-purple-50/30">
                <div class="flex items-center justify-between border-b border-purple-200 pb-2">
                  <span class="font-bold text-purple-900 text-xs flex items-center gap-1.5 uppercase">
                    <i class="fa-solid fa-house-user text-purple-600"></i> Ở Nhà
                  </span>
                  <button type="button" id="btnAddNoteNha" onclick="addNoteRow('nha')" class="hidden bg-purple-600 hover:bg-purple-700 text-white font-bold px-3 py-1 rounded-xl text-xs shadow-sm transition flex items-center gap-1">
                    <i class="fa-solid fa-plus"></i> Thêm dòng
                  </button>
                </div>
                <div id="noteNhaList" class="space-y-2 max-h-[300px] overflow-y-auto pr-1"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- ================= TAB: TỔNG QUAN (CÔNG VIỆC) ================= -->
        <div id="tab-overview" class="tab-content hidden space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-sm border">
            <div>
              <h2 class="text-xl font-extrabold text-slate-800">Bảng Phân Công & Nhắc Việc</h2>
              <p class="text-xs text-slate-500">Xem việc cần làm, xác nhận và theo dõi tiến độ</p>
            </div>
            <button id="btnAddTask" onclick="openTaskModal()" class="hidden bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow transition flex items-center justify-center gap-2">
              <i class="fa-solid fa-circle-plus"></i> Giao việc mới
            </button>
          </div>

          <div class="bg-white p-3.5 rounded-2xl shadow-sm border grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Lọc theo tháng</label>
              <select id="filterMonth" onchange="renderTasks()" class="w-full p-2 border rounded-xl text-xs font-semibold bg-slate-50 outline-none">
                <option value="all">📅 Tất cả các tháng</option>
                <option value="1">Tháng 1</option><option value="2">Tháng 2</option><option value="3">Tháng 3</option>
                <option value="4">Tháng 4</option><option value="5">Tháng 5</option><option value="6">Tháng 6</option>
                <option value="7">Tháng 7</option><option value="8">Tháng 8</option><option value="9">Tháng 9</option>
                <option value="10">Tháng 10</option><option value="11">Tháng 11</option><option value="12">Tháng 12</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Lọc trạng thái</label>
              <select id="filterStatus" onchange="renderTasks()" class="w-full p-2 border rounded-xl text-xs font-semibold bg-slate-50 outline-none">
                <option value="all">📋 Tất cả công việc</option>
                <option value="my_pending">🚨 Việc của tôi (Chưa xong)</option>
                <option value="my_done">✅ Việc của tôi (Đã xong)</option>
                <option value="class_pending">⏳ Lớp chưa xong 100%</option>
                <option value="class_done">🎉 Lớp đã xong 100%</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Sắp xếp theo</label>
              <select id="sortTaskBy" onchange="renderTasks()" class="w-full p-2 border rounded-xl text-xs font-semibold bg-slate-50 outline-none">
                <option value="deadline_asc">⏳ Hạn chót (Sắp tới trước)</option>
                <option value="created_desc">🕒 Ngày đăng (Mới nhất)</option>
                <option value="created_asc">🕒 Ngày đăng (Cũ nhất)</option>
              </select>
            </div>
            <div class="flex items-end">
              <button onclick="loadData()" class="w-full p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition flex items-center justify-center gap-1.5">
                <i class="fa-solid fa-arrows-rotate"></i> Làm mới
              </button>
            </div>
          </div>

          <div id="taskList" class="flex flex-col gap-3.5"></div>
        </div>

        <!-- ================= TAB: ĐIỂM CỘNG / TRỪ TÍCH LŨY ================= -->
        <div id="tab-bonus" class="tab-content hidden space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-sm border">
            <div>
              <h2 class="text-xl font-extrabold text-slate-800">Sổ Tích Lũy Điểm Cộng & Điểm Trừ</h2>
              <p class="text-xs text-slate-500">Ghi nhận điểm thi đua, cộng phát biểu bài & trừ điểm nề nếp</p>
            </div>
            <div class="flex items-center gap-2">
              <button id="btnAddBonus" onclick="openBonusBatchModal()" class="hidden bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition flex items-center gap-2">
                <i class="fa-solid fa-plus-circle"></i> Ghi Điểm Cộng / Trừ
              </button>
            </div>
          </div>

          <div class="bg-white p-3 rounded-2xl shadow-sm border flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2">
              <button onclick="switchBonusSubView('summary')" id="btnSubBonusSummary" class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800 transition">
                <i class="fa-solid fa-chart-simple mr-1"></i> Bảng Tổng Điểm
              </button>
              <button onclick="switchBonusSubView('history')" id="btnSubBonusHistory" class="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition">
                <i class="fa-solid fa-clock-rotate-left mr-1"></i> Lịch Sử Chi Tiết
              </button>
            </div>

            <div class="flex items-center gap-2 flex-1 max-w-xs">
              <select id="filterBonusSubject" onchange="renderBonusView()" class="p-2 border rounded-xl text-xs bg-slate-50 outline-none w-full font-semibold">
                <option value="all">📚 Tất cả các môn</option>
                <optgroup label="── Môn bắt buộc ──">
                  <option value="Toán">Toán</option>
                  <option value="Ngữ văn">Ngữ văn</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Lịch sử">Lịch sử</option>
                  <option value="Giáo dục thể chất">Giáo dục thể chất</option>
                  <option value="GDQP&AN">Giáo dục Quốc phòng & An ninh</option>
                </optgroup>
                <optgroup label="── Môn lựa chọn & Hoạt động ──">
                  <option value="Vật lí">Vật lí</option>
                  <option value="Hóa học">Hóa học</option>
                  <option value="Sinh học">Sinh học</option>
                  <option value="Địa lí">Địa lí</option>
                  <option value="GDKT&PL">GDKT & Pháp luật (KTPL)</option>
                  <option value="Tin học">Tin học</option>
                  <option value="Công nghệ">Công nghệ</option>
                  <option value="Âm nhạc">Âm nhạc</option>
                  <option value="Mĩ thuật">Mĩ thuật</option>
                  <option value="HĐTN-HN">HĐ Trải nghiệm, Hướng nghiệp</option>
                  <option value="GDĐP">Giáo dục địa phương</option>
                </optgroup>
              </select>
            </div>
          </div>

          <div id="bonusSummaryView" class="bg-white rounded-2xl shadow-sm border overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-xs text-left">
              <thead class="bg-[#19376D] text-white font-bold uppercase text-[11px]">
                <tr>
                  <th class="p-3 text-center w-12">STT</th>
                  <th class="p-3">Mã HS</th>
                  <th class="p-3">Họ và Tên</th>
                  <th class="p-3 text-center">Tổng Điểm Cộng</th>
                  <th class="p-3 text-center">Tổng Điểm Trừ</th>
                  <th class="p-3 text-center font-extrabold">Điểm Còn Lại</th>
                  <th class="p-3 text-center">Xem Lịch Sử</th>
                </tr>
              </thead>
              <tbody id="bonusSummaryTableBody" class="divide-y divide-slate-100"></tbody>
            </table>
          </div>

          <div id="bonusHistoryView" class="hidden bg-white rounded-2xl shadow-sm border overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-xs text-left">
              <thead class="bg-[#19376D] text-white font-bold uppercase text-[11px]">
                <tr>
                  <th class="p-3 text-center w-10">STT</th>
                  <th class="p-3">Học Sinh</th>
                  <th class="p-3">Môn Học</th>
                  <th class="p-3 text-center">Điểm Ghi</th>
                  <th class="p-3 text-center">Quy Ước</th>
                  <th class="p-3">Lý Do / Nội Dung</th>
                  <th class="p-3">Thời Gian</th>
                  <th class="p-3">Người Ghi</th>
                  <th id="thBonusAction" class="p-3 text-center w-20">Thao Tác</th>
                </tr>
              </thead>
              <tbody id="bonusHistoryTableBody" class="divide-y divide-slate-100"></tbody>
            </table>
          </div>
        </div>

        <!-- ================= TAB: VI PHẠM & NỀ NẾP ================= -->
        <div id="tab-violation" class="tab-content hidden space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
            <div>
              <h2 class="text-lg sm:text-xl font-extrabold text-slate-800 flex items-center gap-2">
                <i class="fa-solid fa-triangle-exclamation text-amber-600"></i> Sổ Quản Lý Vi Phạm & Nề Nếp
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">Khởi điểm 100 điểm/tháng. Thống kê điểm thi đua theo tuần & tháng</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button id="btnConfigVp" onclick="openVpConfigModal()" class="bg-slate-700 hover:bg-slate-800 text-white px-3.5 py-2.5 rounded-xl font-bold text-xs shadow transition flex items-center gap-1.5">
                <i class="fa-solid fa-gear"></i> Quản Lý Danh Mục
              </button>
              <button id="btnAddViolation" onclick="openViolationBatchModal()" class="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition flex items-center gap-2">
                <i class="fa-solid fa-plus-circle"></i> Ghi Nhận Nề Nếp
              </button>
            </div>
          </div>

          <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button onclick="switchViolationSubView('summary')" id="btnSubVpSummary" class="flex-1 py-1.5 rounded-lg text-xs font-bold bg-amber-200/80 text-amber-900 transition shadow-sm">
                Bảng Điểm
              </button>
              <button onclick="switchViolationSubView('history')" id="btnSubVpHistory" class="flex-1 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition">
                Lịch Sử
              </button>
            </div>

            <div>
              <select id="filterVpYear" aria-label="Năm ghi nhận" onchange="renderViolationsView()" class="w-full p-2 border border-slate-300 rounded-xl text-xs font-semibold bg-slate-50 outline-none">
                <option value="all">Tất cả các năm</option>
              </select>
            </div>

            <div>
              <select id="filterVpMonth" onchange="renderViolationsView()" class="w-full p-2 border border-slate-300 rounded-xl text-xs font-semibold bg-slate-50 outline-none">
                <option value="all">📅 Tất cả các tháng</option>
                <option value="1">Tháng 1</option><option value="2">Tháng 2</option><option value="3">Tháng 3</option>
                <option value="4">Tháng 4</option><option value="5">Tháng 5</option><option value="6">Tháng 6</option>
                <option value="7">Tháng 7</option><option value="8">Tháng 8</option><option value="9">Tháng 9</option>
                <option value="10">Tháng 10</option><option value="11">Tháng 11</option><option value="12">Tháng 12</option>
              </select>
            </div>

            <div>
              <select id="filterVpWeek" onchange="renderViolationsView()" class="w-full p-2 border border-slate-300 rounded-xl text-xs font-semibold bg-slate-50 outline-none">
                <option value="all">🗓️ Cả tháng (Tất cả các tuần)</option>
                <option value="1">Tuần 1 (T2 - CN đầu tháng)</option>
                <option value="2">Tuần 2 (T2 - CN)</option>
                <option value="3">Tuần 3 (T2 - CN)</option>
                <option value="4">Tuần 4 (T2 - CN)</option>
                <option value="5">Tuần 5 (T2 - CN)</option>
                <option value="6">Tuần 6 (T2 - CN cuối tháng)</option>
              </select>
            </div>

            <div>
              <button onclick="exportVpExcel()" class="w-full p-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm">
                <i class="fa-solid fa-file-excel text-sm"></i> Xuất Excel (Bản Đẹp)
              </button>
            </div>

            <div>
              <button onclick="loadData()" class="w-full p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition flex items-center justify-center gap-1.5 border border-slate-200">
                <i class="fa-solid fa-arrows-rotate"></i> Làm mới
              </button>
            </div>
          </div>

          <div id="vpSummaryView" class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-xs text-left">
              <thead class="bg-[#19376D] text-white font-bold uppercase text-[11px]">
                <tr>
                  <th class="p-3 text-center w-12">STT</th>
                  <th class="p-3">Mã HS</th>
                  <th class="p-3">Họ và Tên</th>
                  <th class="p-3 text-center">Điểm Gốc</th>
                  <th class="p-3 text-center">Tổng Thưởng (+)</th>
                  <th class="p-3 text-center">Tổng Phạt (-)</th>
                  <th class="p-3 text-center font-extrabold">Điểm Nề Nếp Hiện Tại</th>
                  <th class="p-3 text-center">Chi Tiết</th>
                </tr>
              </thead>
              <tbody id="vpSummaryTableBody" class="divide-y divide-slate-100"></tbody>
            </table>
          </div>

          <div id="vpHistoryView" class="hidden bg-white rounded-2xl shadow-sm border border-slate-200 overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-xs text-left">
              <thead class="bg-[#19376D] text-white font-bold uppercase text-[11px]">
                <tr>
                  <th class="p-3 text-center w-10">STT</th>
                  <th class="p-3">Học Sinh</th>
                  <th class="p-3">Danh Mục</th>
                  <th class="p-3 text-center">Điểm</th>
                  <th class="p-3">Chi Tiết / Lý Do</th>
                  <th class="p-3">Ngày ghi nhận</th>
                  <th class="p-3">Người Nhập</th>
                  <th id="thVpAction" class="p-3 text-center w-16">Xóa</th>
                </tr>
              </thead>
              <tbody id="violationTableBody" class="divide-y divide-slate-100"></tbody>
            </table>
          </div>
        </div>

        <!-- ================= TAB: QUAY SỐ & SƠ ĐỒ THI ================= -->
        <div id="tab-lucky" class="tab-content hidden space-y-5">
          <div class="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 space-y-4">
            <div class="flex items-center justify-between border-b pb-3">
              <div>
                <h3 class="font-extrabold text-slate-800 text-base flex items-center gap-2">
                  <i class="fa-solid fa-dice text-purple-600 text-lg"></i> Quay Số Bốc Thăm Ngẫu Nhiên
                </h3>
                <p class="text-xs text-slate-400">Chọn danh sách tham gia và bốc ngẫu nhiên số lượng cần</p>
              </div>
              <div id="luckyDrawControl" class="flex items-center gap-2">
                <span class="text-xs font-bold text-slate-600">Số lượng:</span>
                <input type="number" id="luckyQuantity" min="1" value="1" class="border rounded-xl p-2 w-16 text-center font-bold text-sm outline-none">
                <button onclick="runLuckyDraw()" id="btnStartLucky" class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow transition flex items-center gap-1.5">
                  <i class="fa-solid fa-shuffle"></i> Bắt đầu quay
                </button>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="text-xs font-bold text-slate-600 uppercase">Danh sách tham gia quay số (<span id="luckyPoolCount">0</span> bạn)</label>
                <button type="button" onclick="toggleSelectAllLuckyPool()" class="text-blue-600 font-bold text-xs hover:underline">Chọn / Bỏ chọn cả lớp</button>
              </div>
              <div id="luckyStudentPool" class="border rounded-2xl p-2.5 max-h-36 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 bg-slate-50 text-xs"></div>
            </div>

            <div id="luckyResultContainer" class="hidden bg-purple-50/60 p-4 rounded-2xl border border-purple-200 space-y-2">
              <div class="text-xs font-bold text-purple-800 uppercase flex items-center gap-1">
                <i class="fa-solid fa-award"></i> Kết quả trúng thăm:
              </div>
              <div id="luckyResult" class="flex flex-wrap gap-2 pt-1"></div>
            </div>
          </div>

          <div id="seatClassCard" class="bg-white rounded-2xl border border-slate-200 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 class="font-extrabold text-slate-800 text-base flex items-center gap-2">
                  <i class="fa-solid fa-chair text-emerald-600 text-lg"></i> Sơ đồ lớp
                </h3>
                <p id="seatClassLabel" class="text-xs text-slate-500"></p>
              </div>
              <div id="seatEditControls" class="flex flex-wrap items-center gap-2">
                <div class="flex items-center gap-1 text-xs">
                  <span class="font-semibold text-slate-600">Dãy:</span>
                  <input type="number" id="seatCols" value="4" min="1" max="10" onchange="initSeatingGrid()" class="border rounded-xl p-1.5 w-12 text-center font-bold">
                </div>
                <div class="flex items-center gap-1 text-xs">
                  <span class="font-semibold text-slate-600">Hàng:</span>
                  <input type="number" id="seatRows" value="6" min="1" max="15" onchange="initSeatingGrid()" class="border rounded-xl p-1.5 w-12 text-center font-bold">
                </div>
                <button id="btnGenerateSeating" onclick="randomizeUnpinnedSeats()" class="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow transition flex items-center gap-1.5">
                  <i class="fa-solid fa-shuffle"></i> Trộn sơ đồ
                </button>
                <button id="btnResetSeats" onclick="resetAllSeats()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl font-bold text-xs transition">
                  <i class="fa-solid fa-arrow-rotate-left"></i> Đặt lại
                </button>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span id="seatSaveStatus" class="text-slate-500" role="status">Đang tải sơ đồ...</span>
              <div id="seatSaveControls" class="hidden flex flex-wrap gap-2">
                <button id="btnRestoreSeats" type="button" onclick="restoreSavedSeating()" class="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold">Khôi phục bản lưu</button>
                <button id="btnSaveSeats" type="button" onclick="saveSeatingPlan()" class="px-3 py-2 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50"><i class="fa-solid fa-floppy-disk"></i> Lưu sơ đồ</button>
                <button id="btnExportSeatImages" type="button" onclick="exportSeatingImages()" class="px-3 py-2 rounded-xl bg-violet-600 text-white font-bold"><i class="fa-solid fa-image"></i> Xuất 2 ảnh</button>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2">
              <div id="seatViewSwitch" role="group" aria-label="Góc nhìn sơ đồ lớp">
                <button id="seatViewStudent" type="button" aria-pressed="true" onclick="setSeatView('student')">Góc học sinh</button>
                <button id="seatViewTeacher" type="button" aria-pressed="false" onclick="setSeatView('teacher')">Góc giáo viên</button>
              </div>
              <span id="seatViewHint"></span>
            </div>
            <div id="seatingGridContainer" tabindex="0" role="region" aria-label="Sơ đồ lớp, cuộn để xem toàn bộ">
              <div id="seatMap" data-view="student">
                <div id="seatDesk">BỤC GIẢNG / BÀN GIÁO VIÊN</div>
                <div id="seatingPlan"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- ================= TAB: QUỸ LỚP ================= -->
        <div id="tab-fund" class="tab-content hidden space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl shadow-sm border">
            <div>
              <h2 class="text-xl font-extrabold text-slate-800">Quản Lý Thu - Chi & Quỹ Lớp</h2>
              <p class="text-xs text-slate-500">Minh bạch thu chi, quỹ thưởng và tình trạng nộp quỹ của từng học sinh</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button id="btnAddFundThu" onclick="openCreateFundModal('THU')" class="hidden bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow transition flex items-center gap-1.5">
                <i class="fa-solid fa-hand-holding-dollar"></i> Tạo Khoản Thu
              </button>
              <button id="btnAddFundChi" onclick="openCreateFundModal('CHI')" class="hidden bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow transition flex items-center gap-1.5">
                <i class="fa-solid fa-money-bill-transfer"></i> Tạo Khoản Chi
              </button>
              <button id="btnAddFundThuong" onclick="openCreateFundModal('THUONG')" class="hidden bg-amber-500 hover:bg-amber-600 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow transition flex items-center gap-1.5">
                <i class="fa-solid fa-gift"></i> Thưởng Khác
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div class="bg-white p-4 rounded-2xl border border-purple-100 shadow-sm">
              <div class="text-slate-400 font-bold uppercase text-[10px]">Đã Thu Từ HS</div>
              <div id="statFundCollected" class="text-base sm:text-lg font-black text-purple-700 mt-1">0 đ</div>
            </div>
            <div class="bg-white p-4 rounded-2xl border border-amber-100 shadow-sm">
              <div class="text-slate-400 font-bold uppercase text-[10px]">Thưởng Khác (+)</div>
              <div id="statFundBonus" class="text-base sm:text-lg font-black text-amber-600 mt-1">0 đ</div>
            </div>
            <div class="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm">
              <div class="text-slate-400 font-bold uppercase text-[10px]">Tổng Đã Chi (-)</div>
              <div id="statFundSpent" class="text-base sm:text-lg font-black text-rose-600 mt-1">0 đ</div>
            </div>
            <div class="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm bg-gradient-to-br from-white to-emerald-50/50">
              <div class="text-slate-400 font-bold uppercase text-[10px]">Quỹ Còn Lại</div>
              <div id="statFundBalance" class="text-base sm:text-lg font-black text-emerald-700 mt-1">0 đ</div>
            </div>
          </div>

          <div class="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="font-extrabold text-sm sm:text-base text-slate-800 flex items-center gap-2">
                <i class="fa-solid fa-receipt text-slate-600"></i> Lịch Sử Chi Tiêu & Quỹ Thưởng Khác
              </h3>
              <span class="text-[11px] text-slate-400 italic">(Hiển thị tự động cuộn)</span>
            </div>
            
            <div class="overflow-x-auto rounded-xl border border-slate-200 max-h-[360px] overflow-y-auto">
              <table class="min-w-full divide-y divide-slate-200 text-xs text-left">
                <thead class="bg-[#19376D] text-white font-bold uppercase text-[11px] sticky top-0 z-10 shadow">
                  <tr>
                    <th class="p-3 text-center w-10 bg-[#19376D]">STT</th>
                    <th class="p-3 bg-[#19376D]">Phân Loại</th>
                    <th class="p-3 bg-[#19376D]">Nội Dung</th>
                    <th class="p-3 text-right bg-[#19376D]">Số Tiền</th>
                    <th class="p-3 bg-[#19376D]">Thời Gian</th>
                    <th class="p-3 bg-[#19376D]">Người Nhập</th>
                    <th id="thFundOtherAction" class="p-3 text-center w-16 bg-[#19376D]">Xóa</th>
                  </tr>
                </thead>
                <tbody id="fundOtherTransactionTableBody" class="divide-y divide-slate-100"></tbody>
              </table>
            </div>
          </div>

          <div class="space-y-3">
            <h3 class="font-extrabold text-sm sm:text-base text-slate-800 flex items-center gap-2">
              <i class="fa-solid fa-list-check text-purple-600"></i> Các Khoản Thu Từ Học Sinh
            </h3>
            <div id="fundCollectionList" class="space-y-4"></div>
          </div>
        </div>

        <div id="tab-homeroom" class="tab-content hidden space-y-3">
          <div class="bg-white rounded-2xl border p-3 sm:p-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-extrabold text-lg text-slate-800"><i class="fa-solid fa-book-open text-emerald-600 mr-2"></i>Sổ chủ nhiệm</h2><div class="flex flex-wrap gap-2 items-center text-xs"><select id="hrKind" class="border rounded-lg p-2 font-bold" onchange="changeHomeroomPeriod()"><option value="week">Báo cáo tuần</option><option value="month">Báo cáo tháng</option></select><input type="date" id="hrDate" class="border rounded-lg p-2" onchange="changeHomeroomPeriod()"><button type="button" onclick="shiftHomeroom(-1)" class="px-2 py-2 bg-slate-100 rounded-lg">◀</button><button type="button" onclick="shiftHomeroom(1)" class="px-2 py-2 bg-slate-100 rounded-lg">▶</button><button type="button" onclick="loadHomeroom()" class="px-3 py-2 bg-slate-100 rounded-lg font-bold">Làm mới</button></div></div>
            <div id="hrPeriod" class="text-xs font-bold text-emerald-800"></div><div id="hrStatus" role="status" class="text-xs text-slate-500"></div>
            <div id="hrStats" class="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs"></div>
            <p id="hrStatsNote" class="text-[11px] text-slate-500"></p>
            <details id="hrTimingDetail" class="hidden border rounded-lg px-2.5 py-2 text-xs"><summary class="cursor-pointer font-bold text-slate-700">Tiến độ từng học sinh (đúng hạn / quá hạn)</summary><div id="hrTimingStudents" class="overflow-x-auto mt-2"></div></details>
          </div>
          <details id="hrSupportPanel" class="hidden bg-white border rounded-xl p-3 text-xs">
            <summary class="cursor-pointer font-bold text-slate-800">GVCN: Ghi nhận tích cực và nội dung cần quan tâm <span id="hrSupportCount" class="text-slate-500 font-normal"></span></summary>
            <div class="mt-2 space-y-2">
              <p class="text-slate-500">Dữ liệu trong kỳ đang chọn, dùng để trao đổi và hỗ trợ; không phải xếp loại rèn luyện. Chỉ GVCN xem mục này.</p>
              <div class="flex flex-wrap gap-2"><select id="hrSupportFilter" onchange="renderHrSupport()" class="border rounded-lg px-2 py-1.5"><option value="all">Tất cả ghi nhận</option><option value="positive">Ghi nhận tích cực</option><option value="attention">Cần xem xét, hỗ trợ</option><option value="overdue">Còn nhiệm vụ quá hạn</option></select><input id="hrSupportSearch" oninput="renderHrSupport()" placeholder="Tìm học sinh hoặc tổ" class="border rounded-lg px-2 py-1.5 flex-1 min-w-[120px]"></div>
              <div id="hrSupportRows" class="overflow-x-auto"></div>
            </div>
          </details>
          <details id="hrPreviousPanel" class="hidden bg-white border rounded-xl p-3 text-xs">
            <summary class="cursor-pointer font-bold text-slate-800">Đối chiếu kế hoạch kỳ trước <span id="hrPreviousLabel" class="text-slate-500 font-normal"></span></summary>
            <div id="hrPreviousRows" class="space-y-2 mt-2"></div>
            <p class="text-slate-500 mt-2">Đối chiếu khi viết kết quả kỳ này. Không tự đánh dấu hoàn thành hoặc tự sao chép kế hoạch.</p>
          </details>
          <div id="hrForm" class="hidden bg-white border rounded-2xl p-3 sm:p-4 space-y-2">
            <div class="flex flex-wrap justify-between gap-2"><h3 id="hrFormTitle" class="font-bold text-slate-800">Báo cáo của tôi</h3><span id="hrOwnStatus" class="text-xs font-bold text-emerald-700"></span></div>
            <div id="hrFeedback" class="hidden text-xs text-amber-800 bg-amber-50 rounded-lg p-2 whitespace-pre-wrap"></div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              <label class="font-bold">Ưu điểm, kết quả, ghi nhận tích cực<textarea id="hrPositives" maxlength="6000" rows="4" class="block w-full border rounded-lg p-2 mt-1 font-normal" placeholder="Kết quả đạt được, học sinh tiến bộ..."></textarea></label>
              <label class="font-bold">Hạn chế, vi phạm và nội dung cần hỗ trợ<textarea id="hrLimitations" maxlength="6000" rows="4" class="block w-full border rounded-lg p-2 mt-1 font-normal" placeholder="Nội dung cần khắc phục, nguyên nhân..."></textarea></label>
              <label class="font-bold">Kế hoạch kỳ tiếp theo<textarea id="hrPlan" maxlength="6000" rows="4" class="block w-full border rounded-lg p-2 mt-1 font-normal" placeholder="Công việc – người phụ trách – thời hạn"></textarea></label>
              <label class="font-bold">Kiến nghị, đề xuất hỗ trợ<textarea id="hrRequests" maxlength="6000" rows="4" class="block w-full border rounded-lg p-2 mt-1 font-normal" placeholder="Đề xuất với GVCN..."></textarea></label>
            </div><div id="hrEditButtons" class="flex justify-end gap-2"><button type="button" onclick="saveHomeroom(false)" class="bg-slate-100 px-3 py-2 rounded-lg text-xs font-bold">Lưu nháp</button><button type="button" id="hrSubmit" onclick="saveHomeroom(true)" class="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold">Nộp báo cáo</button></div>
          </div>
          <div id="hrAdmin" class="hidden bg-white border rounded-2xl p-3 sm:p-4 space-y-3">
            <div class="flex flex-wrap justify-between items-center gap-2"><h3 class="font-bold text-slate-800">Tổng hợp báo cáo ban cán sự</h3><button type="button" onclick="exportHomeroomWord()" class="bg-blue-700 text-white rounded-lg px-3 py-2 text-xs font-bold"><i class="fa-solid fa-file-word mr-1"></i>Xuất Word</button></div>
            <div id="hrProgress" class="text-xs text-slate-600"></div><div id="hrReports" class="space-y-2"></div>
            <div id="hrClosePanel" class="hidden border border-emerald-200 rounded-xl p-3 text-xs space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2"><b id="hrCloseState" class="text-emerald-800"></b><button id="hrMinutesExport" type="button" onclick="exportHomeroomWord(true)" class="hidden bg-blue-700 text-white rounded-lg px-3 py-2 font-bold">Xuất biên bản Word</button></div>
              <div id="hrClosedSummary" class="hidden whitespace-pre-wrap text-slate-700"></div>
              <details id="hrCloseForm"><summary class="cursor-pointer font-bold text-emerald-700">Chốt tuần / Lập biên bản sinh hoạt lớp</summary>
                <div class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label>Ngày sinh hoạt<input id="hrMeetingDate" type="date" class="block w-full border rounded-lg p-2"></label>
                  <label>Giờ, địa điểm (nếu có)<input id="hrMeetingLocation" maxlength="300" class="block w-full border rounded-lg p-2" placeholder="Tiết 5, phòng học..."></label>
                  <label>Chủ trì<input id="hrMeetingChair" maxlength="200" class="block w-full border rounded-lg p-2"></label>
                  <label>Thư ký<input id="hrMeetingSecretary" maxlength="200" class="block w-full border rounded-lg p-2"></label>
                  <label class="sm:col-span-2">Thành phần / có mặt, vắng mặt<input id="hrMeetingAttendance" maxlength="300" class="block w-full border rounded-lg p-2" placeholder="Ghi theo thực tế buổi họp"></label>
                  <label class="sm:col-span-2 font-bold">Kết luận GVCN và kế hoạch đã thống nhất<textarea id="hrMeetingConclusion" maxlength="6000" rows="4" class="block w-full border rounded-lg p-2 font-normal"></textarea></label>
                </div>
                <p class="text-slate-500 mt-2">Chỉ chốt khi đã sinh hoạt lớp. Báo cáo đã duyệt và số liệu được lưu cố định; các báo cáo chưa duyệt không vào biên bản. Tuần không họp: không cần chốt.</p>
                <div class="flex justify-end mt-2"><button type="button" onclick="closeHrWeek()" class="bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg">Chốt tuần</button></div>
              </details>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>

  <!-- ================= CÁC MODAL ================= -->

  <!-- MODAL GHI VI PHẠM / THƯỞNG NỀ NẾP -->
  <div id="violationBatchModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl">
      <div class="flex justify-between items-center pb-3 border-b border-slate-200 mb-3">
        <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
          <i class="fa-solid fa-triangle-exclamation text-amber-600"></i> Ghi Nhận Nề Nếp & Vi Phạm
        </h3>
        <button type="button" onclick="closeViolationBatchModal()" class="text-slate-400 hover:text-slate-600 text-xl p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="overflow-y-auto flex-1 space-y-3.5 pr-1 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-slate-600 uppercase mb-1">Loại ghi nhận *</label>
            <select id="vpType" onchange="onVpTypeChange()" class="w-full p-2.5 border rounded-xl outline-none font-bold">
              <option value="TRU">➖ Vi Phạm / Trừ Điểm</option>
              <option value="CONG">➕ Khen Thưởng / Cộng Điểm</option>
            </select>
          </div>
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block font-bold text-slate-600 uppercase">Danh mục nề nếp *</label>
              <button type="button" id="btnVpConfigInModal" onclick="openVpConfigModal()" class="text-xs text-amber-600 hover:text-amber-700 font-bold flex items-center gap-1">
                <i class="fa-solid fa-gear"></i> Quản lý
              </button>
            </div>
            <select id="vpPresetCategory" onchange="onVpCategorySelect()" class="w-full min-w-0 max-w-full p-2.5 border rounded-xl outline-none font-bold text-blue-700 bg-blue-50/50"></select>
          </div>
        </div>

        <div class="bg-amber-50 border border-amber-100 p-3 rounded-xl">
          <label for="vpDateInput" class="block font-bold text-slate-700 mb-1">Ngày xảy ra / ngày ghi nhận *</label>
          <input type="date" id="vpDateInput" required class="w-full min-w-0 p-2 border border-slate-300 rounded-lg bg-white outline-none font-semibold">
          <p id="vpDateHelp" class="text-[11px] text-slate-600 mt-1"></p>
        </div>

        <div class="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border">
          <div>
            <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Số điểm (Điểm)</label>
            <input type="number" id="vpScoreInput" step="1" oninput="updateVpScoreBadge()" class="w-full p-2 border rounded-xl text-center font-bold bg-white outline-none">
          </div>
          <div class="flex items-center justify-center">
            <span id="vpScoreBadgePreview" class="px-4 py-2 rounded-xl font-extrabold text-sm bg-red-100 text-red-700">-10 điểm</span>
          </div>
        </div>

        <label id="vpDoubleSaoDoWrap" class="hidden items-center gap-2 bg-amber-50 border border-amber-100 p-2.5 rounded-xl text-xs text-slate-700">
          <input type="checkbox" id="vpDoubleSaoDo" onchange="onVpDoubleSaoDoChange()" class="w-4 h-4 accent-amber-600">
          <span>Trừ gấp đôi (chỉ chọn khi học sinh vi phạm là thành viên Đội Sao đỏ)</span>
        </label>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">
            Nội dung chi tiết <span id="vpNoteRequiredSign" class="text-red-500 hidden">*</span>
          </label>
          <input type="text" id="vpDetailInput" placeholder="Nhập ghi chú chi tiết nếu có..." class="w-full p-2.5 border rounded-xl outline-none">
        </div>

        <div>
          <div class="flex justify-between items-center mb-1">
            <label class="block font-bold text-slate-600 uppercase">Chọn những học sinh *</label>
            <button type="button" id="btnSelectAllVp" onclick="toggleSelectAllVpStudents()" class="text-blue-600 font-bold hover:underline">Chọn cả lớp</button>
          </div>
          <div id="vpStudentCheckList" class="border rounded-2xl p-2.5 max-h-40 overflow-y-auto grid grid-cols-2 gap-1.5 bg-slate-50 text-xs"></div>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-200 flex justify-end gap-2 mt-3">
        <button type="button" onclick="closeViolationBatchModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button type="button" onclick="submitBatchViolations()" id="btnSubmitVpBatch" class="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow">Lưu Tất Cả</button>
      </div>
    </div>
  </div>

  <!-- MODAL TẠO GIAO DỊCH QUỸ -->
  <div id="fundCreateModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl text-left">
      <div class="flex justify-between items-center pb-3 border-b mb-4">
        <h3 id="fundModalTitle" class="font-bold text-slate-800 text-base flex items-center gap-2">
          <i class="fa-solid fa-plus-circle text-purple-600"></i> Tạo Giao Dịch Quỹ
        </h3>
        <button onclick="closeCreateFundModal()" class="text-slate-400 hover:text-slate-600 text-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <input type="hidden" id="fundType">
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Nội dung giao dịch <span class="text-red-500">*</span></label>
          <input type="text" id="fundTitle" class="w-full p-2.5 border rounded-xl outline-none font-semibold" placeholder="VD: Thu tiền quỹ lớp HK1, Mua nước uống...">
        </div>

        <div>
          <label id="fundAmountLabel" class="block font-bold text-slate-600 uppercase mb-1">Số tiền (VNĐ) <span class="text-red-500">*</span></label>
          <input type="number" id="fundAmount" min="1000" step="1000" class="w-full p-2.5 border rounded-xl outline-none font-mono font-bold text-sm" placeholder="VD: 50000">
        </div>

        <div id="fundDeadlineContainer">
          <label class="block font-bold text-slate-600 uppercase mb-1">Hạn đóng (Tùy chọn)</label>
          <input type="date" id="fundDeadline" class="w-full p-2.5 border rounded-xl outline-none">
        </div>
      </div>

      <div class="pt-4 border-t flex justify-end gap-2 mt-4">
        <button onclick="closeCreateFundModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button onclick="submitCreateFund()" id="btnSubmitCreateFund" class="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow">Xác nhận tạo</button>
      </div>
    </div>
  </div>

  <!-- MODAL GHI ĐIỂM CỘNG/TRỪ HÀNG LOẠT -->
  <div id="bonusBatchModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-6 w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl">
      <div class="flex justify-between items-center pb-3 border-b mb-3">
        <h3 class="font-bold text-slate-800 text-base flex items-center gap-2"><i class="fa-solid fa-award text-emerald-600"></i> Ghi Điểm Cộng / Điểm Trừ</h3>
        <button onclick="closeBonusBatchModal()" class="text-slate-400 hover:text-slate-600 text-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="overflow-y-auto flex-1 space-y-3.5 pr-1 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-slate-600 uppercase mb-1">Môn học *</label>
            <select id="bnSubject" class="w-full p-2.5 border rounded-xl outline-none font-bold text-blue-700 bg-blue-50/50">
              <optgroup label="── Môn bắt buộc ──">
                <option value="Toán">Toán</option><option value="Ngữ văn">Ngữ văn</option><option value="Tiếng Anh">Tiếng Anh</option><option value="Lịch sử">Lịch sử</option><option value="Giáo dục thể chất">Giáo dục thể chất</option><option value="GDQP&AN">Giáo dục Quốc phòng & An ninh</option>
              </optgroup>
              <optgroup label="── Môn lựa chọn & Hoạt động ──">
                <option value="Vật lí">Vật lí</option><option value="Hóa học">Hóa học</option><option value="Sinh học">Sinh học</option><option value="Địa lí">Địa lí</option><option value="GDKT&PL">GDKT & Pháp luật (KTPL)</option><option value="Tin học">Tin học</option><option value="Công nghệ">Công nghệ</option><option value="Âm nhạc">Âm nhạc</option><option value="Mĩ thuật">Mĩ thuật</option><option value="HĐTN-HN">HĐ Trải nghiệm, Hướng nghiệp</option><option value="GDĐP">Giáo dục địa phương</option>
              </optgroup>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-600 uppercase mb-1">Loại điểm *</label>
            <select id="bnType" onchange="calculateBonusTotalScore()" class="w-full p-2.5 border rounded-xl outline-none font-bold">
              <option value="plus">➕ Điểm Cộng (Khen thưởng, phát biểu)</option>
              <option value="minus">➖ Điểm Trừ (Nhắc nhở, thiếu bài)</option>
            </select>
          </div>
        </div>

        <div class="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
          <div class="font-bold text-slate-700 uppercase flex items-center justify-between">
            <span><i class="fa-solid fa-calculator mr-1"></i> Quy ước tính điểm:</span>
            <span id="bnFinalScorePreview" class="text-emerald-700 font-extrabold text-sm">+0.25 điểm</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] text-slate-500 font-semibold mb-0.5">Số lượng dấu (+ / -)</label>
              <input type="number" id="bnCount" value="1" min="1" step="1" oninput="calculateBonusTotalScore()" class="w-full p-2 border rounded-xl text-center font-bold bg-white outline-none">
            </div>
            <div>
              <label class="block text-[11px] text-slate-500 font-semibold mb-0.5">Hệ số đổi (1 dấu = bao nhiêu điểm)</label>
              <input type="number" id="bnRate" value="0.25" min="0.05" step="0.05" oninput="calculateBonusTotalScore()" class="w-full p-2 border rounded-xl text-center font-bold bg-white outline-none">
            </div>
          </div>
        </div>

        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Lý do / Nội dung ghi nhận (Tùy chọn)</label>
          <input type="text" id="bnReason" placeholder="Để trống nếu không có (VD: Phát biểu bài, làm bài tập...)" class="w-full p-2.5 border rounded-xl outline-none">
        </div>

        <div>
          <div class="flex justify-between items-center mb-1">
            <label class="block font-bold text-slate-600 uppercase">Chọn những học sinh nhận điểm *</label>
            <button type="button" id="btnSelectAllBonus" onclick="toggleSelectAllBonusStudents()" class="text-blue-600 font-bold hover:underline">Chọn cả lớp</button>
          </div>
          <div id="bonusStudentCheckList" class="border rounded-2xl p-2.5 max-h-40 overflow-y-auto grid grid-cols-2 gap-1.5 bg-slate-50 text-xs"></div>
        </div>
      </div>

      <div class="pt-3 border-t flex justify-end gap-2 mt-3">
        <button onclick="closeBonusBatchModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button onclick="submitBatchBonus()" id="btnSubmitBonusBatch" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow">Lưu Tất Cả</button>
      </div>
    </div>
  </div>

  <!-- MODAL SỬA ĐIỂM CỘNG ĐÃ GHI -->
  <div id="editBonusModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl text-left">
      <div class="flex justify-between items-center pb-3 border-b mb-3">
        <h3 class="font-bold text-slate-800 text-sm"><i class="fa-solid fa-pen text-blue-600 mr-1"></i> Sửa Điểm Đã Ghi</h3>
        <button onclick="closeEditBonusModal()" class="text-slate-400 hover:text-slate-600 text-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <input type="hidden" id="edBonusId">
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Học sinh</label>
          <input type="text" id="edBonusStudentName" readonly class="w-full p-2 bg-slate-100 border rounded-xl font-bold text-slate-700 outline-none">
        </div>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Môn học</label>
          <select id="edBonusSubject" class="w-full p-2 border rounded-xl outline-none font-bold">
            <option value="Toán">Toán</option><option value="Ngữ văn">Ngữ văn</option><option value="Tiếng Anh">Tiếng Anh</option>
            <option value="Vật lí">Vật lí</option><option value="Hóa học">Hóa học</option><option value="Sinh học">Sinh học</option>
            <option value="Lịch sử">Lịch sử</option><option value="Địa lí">Địa lí</option><option value="GDKT&PL">GDKT & Pháp luật</option>
            <option value="Tin học">Tin học</option>
          </select>
        </div>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Số điểm</label>
          <input type="number" id="edBonusScore" step="0.05" class="w-full p-2 border rounded-xl outline-none font-bold">
        </div>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Lý do</label>
          <input type="text" id="edBonusReason" class="w-full p-2 border rounded-xl outline-none">
        </div>
      </div>
      <div class="pt-4 border-t flex justify-end gap-2 mt-4">
        <button onclick="closeEditBonusModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button onclick="submitUpdateBonus()" id="btnSubmitUpdateBonus" class="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shadow">Cập nhật</button>
      </div>
    </div>
  </div>

  <!-- MODAL SỬA THÔNG TIN HỌC SINH -->
  <div id="editStudentModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-50" role="dialog" aria-modal="true" aria-labelledby="editStudentTitle">
    <div id="editStudentPanel" class="shadow-2xl text-left">
      <div id="editStudentHeader">
        <h3 id="editStudentTitle" class="font-bold text-slate-800 text-base"><i class="fa-solid fa-user-pen text-blue-600"></i> Sửa thông tin học sinh</h3>
        <button type="button" onclick="closeEditStudentModal()" aria-label="Đóng" class="text-slate-500 hover:text-slate-700 px-2 text-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div id="editStudentBody">
        <div><label for="edStudentMaHS" class="font-bold text-slate-600">Mã học sinh</label><input class="w-full p-2.5 border rounded-xl bg-slate-100 font-mono font-bold text-slate-700 outline-none" id="edStudentMaHS" readonly="" type="text"/></div>
        <div><label for="edStudentPass" class="font-bold text-slate-600">Mật khẩu mới</label><input class="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-mono" id="edStudentPass" placeholder="Để trống nếu không đổi" autocomplete="new-password" type="password"/></div>
        <div class="student-full"><label for="edStudentHoTen" class="font-bold text-slate-600">Họ và tên</label><input class="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold" id="edStudentHoTen" type="text"/></div>
        <div><label for="edStudentGioiTinh" class="font-bold text-slate-600">Giới tính</label><select class="w-full p-2.5 border rounded-xl outline-none" id="edStudentGioiTinh">
<option value="Nữ">Nữ</option>
<option value="Nam">Nam</option>
</select></div>
        <div><label for="edStudentNgaySinh" class="font-bold text-slate-600">Ngày sinh</label><input class="w-full p-2.5 border rounded-xl outline-none font-mono" id="edStudentNgaySinh" placeholder="dd/mm/yyyy" type="text"/></div>
        <div><label for="edStudentSoHS" class="font-bold text-slate-600">Số ĐT học sinh</label><input class="w-full p-2.5 border rounded-xl outline-none font-mono" id="edStudentSoHS" placeholder="090..." type="text"/></div>
        <div><label for="edStudentSoPH" class="font-bold text-slate-600">Số ĐT phụ huynh</label><input class="w-full p-2.5 border rounded-xl outline-none font-mono" id="edStudentSoPH" placeholder="012..." type="text"/></div>
        <div class="student-full"><label for="edStudentEmail" class="font-bold text-slate-600">Email học sinh (nhận thông báo)</label><input class="w-full p-2.5 border rounded-xl outline-none font-mono" id="edStudentEmail" placeholder="hocsinh@gmail.com" type="email"/></div>
        <div class="student-full"><label for="edStudentRole" class="font-bold text-slate-600">Chức vụ</label><select class="w-full p-2.5 border rounded-xl outline-none font-bold text-blue-700 bg-blue-50" id="edStudentRole">
<option value="STUDENT">Học sinh</option>
<option value="LopTruong">Lớp Trưởng</option>
<option value="BiThu">Bí Thư</option>
<option value="LopPhoHocTap">Lớp Phó Học Tập</option>
<option value="LopPhoKyLuat">Lớp Phó Kỷ Luật / Trật Tự</option>
<option value="LopPhoLaoDong">Lớp Phó Lao Động</option>
<option value="LopPhoVanNghe">Lớp Phó Văn Nghệ</option>
<option value="ThuQuy">Thủ Quỹ</option>
</select></div>
        <div><label for="edStudentGroup" class="font-bold text-slate-600">Tổ</label><select class="w-full p-2.5 border rounded-xl" id="edStudentGroup"><option value="">Chưa phân tổ</option><option value="1">Tổ 1</option><option value="2">Tổ 2</option><option value="3">Tổ 3</option><option value="4">Tổ 4</option><option value="5">Tổ 5</option><option value="6">Tổ 6</option><option value="7">Tổ 7</option><option value="8">Tổ 8</option><option value="9">Tổ 9</option><option value="10">Tổ 10</option><option value="11">Tổ 11</option><option value="12">Tổ 12</option></select></div>
        <label class="student-leader border bg-emerald-50 font-bold text-slate-700"><input id="edStudentGroupLeader" type="checkbox"/> Tổ trưởng (kiêm nhiệm)</label>
      </div>
      <div id="editStudentFooter">
        <button type="button" onclick="closeEditStudentModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button type="button" onclick="submitEditStudent()" id="btnSubmitEditStudent" class="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow transition">Lưu thay đổi</button>
      </div>
    </div>
  </div>

  <!-- MODAL ĐỔI MẬT KHẨU CÁ NHÂN -->
  <div id="changePassModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl text-left">
      <div class="flex justify-between items-center pb-3 border-b mb-4">
        <h3 class="font-bold text-slate-800 text-base flex items-center gap-2"><i class="fa-solid fa-key text-amber-500"></i> Đổi Mật Khẩu</h3>
        <button onclick="closeChangePassModal()" class="text-slate-400 hover:text-slate-600 text-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Mật khẩu hiện tại</label>
          <input type="password" id="cpOldPass" class="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-amber-500">
        </div>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Mật khẩu mới</label>
          <input type="password" id="cpNewPass" class="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-amber-500">
        </div>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Xác nhận mật khẩu mới</label>
          <input type="password" id="cpConfirmPass" class="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-amber-500">
        </div>
      </div>
      <div class="pt-4 border-t flex justify-end gap-2 mt-4">
        <button onclick="closeChangePassModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button onclick="submitChangePassword()" id="btnSubmitChangePass" class="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs shadow transition">Lưu mật khẩu</button>
      </div>
    </div>
  </div>

  <!-- MODAL HỌC SINH NỘP MINH CHỨNG -->
  <div id="proofUploadModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl text-left">
      <div class="flex justify-between items-center pb-3 border-b mb-4">
        <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
          <i class="fa-solid fa-cloud-arrow-up text-emerald-600"></i> Nộp Minh Chứng Hoàn Thành
        </h3>
        <button onclick="closeProofUploadModal()" class="text-slate-400 hover:text-slate-600 text-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <input type="hidden" id="proofModalTaskId">
      <div class="space-y-3 text-xs">
        <div class="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-emerald-900">
          <div class="font-bold mb-1">📌 Nhiệm vụ: <span id="proofModalTaskTitle">...</span></div>
          <div class="text-[11px] text-emerald-700">File nộp lên sẽ tự động đặt tên thành: <b id="proofModalAutoName" class="font-mono bg-white px-1.5 py-0.5 rounded border">...</b></div>
        </div>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Chọn ảnh hoặc file minh chứng *</label>
          <input type="file" id="studentProofFile" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip" class="w-full p-2 border rounded-xl bg-slate-50 text-xs">
        </div>
      </div>
      <div class="pt-4 border-t flex justify-end gap-2 mt-4">
        <button onclick="closeProofUploadModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button onclick="submitStudentProof()" id="btnSubmitProof" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow transition flex items-center gap-1.5">
          <i class="fa-solid fa-check-double"></i> Tải lên & Hoàn thành
        </button>
      </div>
    </div>
  </div>

  <!-- MODAL GIAO VIỆC -->
  <div id="taskModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-5 w-full max-w-lg flex flex-col shadow-2xl">
      <div class="flex justify-between items-center pb-2 border-b mb-3">
        <h3 class="font-bold text-slate-800"><i class="fa-solid fa-bullhorn text-blue-600 mr-1.5"></i> Giao Công Việc</h3>
        <button onclick="closeTaskModal()" class="text-slate-400 hover:text-slate-600 text-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="space-y-3 overflow-y-auto max-h-[75vh] pr-1 text-xs">
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Tên công việc *</label>
          <input type="text" id="taskTitle" class="w-full p-2.5 border rounded-xl outline-none font-semibold">
        </div>
        <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">Chi tiết</label>
          <textarea id="taskDesc" rows="2" class="w-full p-2.5 border rounded-xl outline-none"></textarea>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block font-bold text-slate-600 uppercase mb-1">Link đính kèm</label>
            <input type="text" id="taskLink" class="w-full p-2 border rounded-xl">
          </div>
          <div>
            <label class="block font-bold text-slate-600 uppercase mb-1">Hạn chót</label>
            <input type="date" id="taskDeadline" class="w-full p-2 border rounded-xl">
          </div>
        </div>
      <div>
          <label class="block font-bold text-slate-600 uppercase mb-1">File Drive đính kèm (Đề bài/Tài liệu)</label>
          <input type="file" id="taskFile" class="w-full text-xs">
        </div>
        <div class="bg-amber-50/70 p-3 rounded-2xl border border-amber-200 space-y-2">
          <label class="flex items-center gap-2 cursor-pointer font-bold text-amber-900 text-xs">
            <input type="checkbox" id="taskRequireProof" onchange="toggleProofCodeInput()" class="w-4 h-4 rounded text-amber-600">
            <span>📸 Bắt buộc học sinh nộp file/ảnh minh chứng khi xác nhận xong</span>
          </label>
          <div id="proofCodeContainer" class="hidden pt-1">
            <label class="block font-bold text-slate-600 uppercase mb-1 text-[11px]">Mã minh chứng (Hệ thống tự ghép: Mã - ID học sinh 6 số) *</label>
            <input type="text" id="taskProofCode" placeholder="VD: BTVN01, DOANPHI, ..." class="w-full p-2 border border-amber-300 rounded-xl bg-white outline-none font-mono font-bold text-xs text-amber-800">
          </div>
        </div>
        <div>
          <div class="flex justify-between items-center mb-1">
            <label class="block font-bold text-slate-600 uppercase">Giao cho ai *</label>
            <button type="button" onclick="toggleSelectAllStudents()" class="text-blue-600 font-bold hover:underline">Chọn cả lớp</button>
          </div>
          <div id="studentCheckList" class="border rounded-xl p-2 max-h-36 overflow-y-auto grid grid-cols-2 gap-1.5 bg-slate-50"></div>
        </div>
      </div>
      <div class="pt-3 border-t flex justify-end gap-2 mt-3">
        <button onclick="closeTaskModal()" class="px-4 py-2 text-slate-600 rounded-xl font-semibold text-xs">Hủy</button>
        <button onclick="submitNewTask()" id="btnSubmitTask" class="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs">Giao việc</button>
      </div>
    </div>
  </div>

  <!-- MODAL QUẢN LÝ DANH MỤC NỀ NẾP & THƯỞNG -->
  <div id="vpConfigModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl text-xs">
      <div class="flex justify-between items-center pb-3 border-b border-slate-200 mb-3">
        <h3 class="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
          <i class="fa-solid fa-gear text-slate-700"></i> Quản Lý Danh Mục Nề Nếp & Thưởng
        </h3>
        <button type="button" onclick="closeVpConfigModal()" class="text-slate-400 hover:text-slate-600 text-xl p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="overflow-y-auto flex-1 space-y-4 pr-1">
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-600 leading-relaxed">
          Mẫu sổ Sao đỏ 2026. Điểm áp dụng cho mỗi đối tượng/lần theo quy định; GVCN kiểm tra trước khi ghi nhận.
          Các trường hợp cắt thi đua (không nộp sổ), mất sổ (hạng chót tuần) xử lý riêng, không quy đổi thành điểm.
          <br>Danh mục có thể thêm, sửa, xóa và lưu; điểm đã ghi trước đây không thay đổi.
        </div>
        <div class="bg-red-50/60 p-3 rounded-2xl border border-red-200">
          <div class="flex justify-between items-center mb-2">
            <label class="font-bold text-red-600 uppercase text-xs">Lỗi vi phạm (Trừ điểm)</label>
            <button type="button" onclick="addPresetRow('TRU')" class="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-[11px] shadow-sm flex items-center gap-1">
              <i class="fa-solid fa-plus"></i> Thêm lỗi
            </button>
          </div>
          <div id="presetTruContainer" class="space-y-2"></div>
        </div>

        <div class="bg-emerald-50/60 p-3 rounded-2xl border border-emerald-200">
          <div class="flex justify-between items-center mb-2">
            <label class="font-bold text-emerald-700 uppercase text-xs">Khen thưởng (Cộng điểm)</label>
            <button type="button" onclick="addPresetRow('CONG')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] shadow-sm flex items-center gap-1">
              <i class="fa-solid fa-plus"></i> Thêm thưởng
            </button>
          </div>
          <div id="presetCongContainer" class="space-y-2"></div>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-200 flex justify-end gap-2 mt-3">
        <button type="button" onclick="closeVpConfigModal()" class="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold">Hủy</button>
        <button type="button" onclick="saveVpPresetsConfigToServer()" id="btnSavePresetConfig" class="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl shadow">Lưu Vào Hệ Thống</button>
      </div>
    </div>
  </div>

  <!-- THANH ĐIỀU HƯỚNG DƯỚI CHO MOBILE -->
  <div class="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex items-center justify-around py-2 px-1 z-50 shadow-2xl text-[10px] font-bold">
    <button onclick="switchTab('tkb')" id="bnav-tkb" class="bnav-btn flex flex-col items-center gap-1 p-1 text-emerald-600 transition">
      <i class="fa-solid fa-calendar-days text-base"></i>
      <span>TKB</span>
    </button>
    <button onclick="switchTab('overview')" id="bnav-overview" class="bnav-btn relative flex flex-col items-center gap-1 p-1 text-slate-400 transition">
      <i class="fa-solid fa-list-check text-base"></i>
      <span>Công việc</span>
      <span id="bnavBadgeWork" class="hidden absolute top-0.5 right-2 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
    </button>
    <button onclick="switchTab('bonus')" id="bnav-bonus" class="bnav-btn flex flex-col items-center gap-1 p-1 text-slate-400 transition">
      <i class="fa-solid fa-star text-base"></i>
      <span>Điểm số</span>
    </button>
    <button onclick="switchTab('violation')" id="bnav-violation" class="bnav-btn flex flex-col items-center gap-1 p-1 text-slate-400 transition">
      <i class="fa-solid fa-triangle-exclamation text-base"></i>
      <span>Vi phạm</span>
    </button>
    <button onclick="switchTab('lucky')" id="bnav-lucky" class="bnav-btn flex flex-col items-center gap-1 p-1 text-slate-400 transition">
      <i class="fa-solid fa-dice text-base"></i>
      <span>Quay số</span>
    </button>
    <button onclick="switchTab('homeroom')" id="bnav-homeroom" class="hidden bnav-btn flex flex-col items-center gap-1 p-1 text-slate-400 transition"><i class="fa-solid fa-book-open text-base"></i><span>Báo cáo</span></button>
    <button onclick="switchTab('fund')" id="bnav-fund" class="bnav-btn relative flex flex-col items-center gap-1 p-1 text-slate-400 transition">
      <i class="fa-solid fa-wallet text-base"></i>
      <span>Quỹ lớp</span>
      <span id="bnavBadgeFund" class="hidden absolute top-0.5 right-2 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
    </button>
  </div>
  <div class="h-16 md:hidden"></div>

  <!-- Xem trước kết quả OCR cục bộ: không sửa TKB hiện tại nếu chưa xác nhận -->
  <div id="tkbAIReviewModal" class="hidden fixed inset-0 bg-black/70 z-[100]" role="dialog" aria-modal="true" aria-label="Quét thời khóa biểu">
    <div id="tkbReviewPanel">
      <div id="tkbReviewHeader"><div><h3 class="font-extrabold text-sm">Quét và kiểm tra TKB</h3><div id="tkbReviewStatus" class="text-slate-600">Đang chuẩn bị...</div><progress id="tkbScanProgress" max="100" value="0" class="w-full"></progress></div><button type="button" onclick="closeTKBAIReview()">Đóng</button></div>
      <div id="tkbReviewBody">
        <section>
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs"><strong>Ảnh đối chiếu</strong><label>Zoom <input type="range" min="100" max="300" value="100" step="25" oninput="tkbReviewZoom(this.value)" id="tkbZoom" style="width:85px;vertical-align:middle"></label><button type="button" id="tkbToggleSource" onclick="tkbToggleSource()" class="hidden">Ảnh gốc</button></div>
          <div id="tkbSourceScroll" class="tkb-review-scroll"><div id="tkbSourceWrap" onclick="tkbPickPoint(event)"><img id="tkbAIOriginalImage" alt="Ảnh thời khóa biểu" draggable="false"><div id="tkbSourceOverlay"></div></div></div>
          <div id="tkbManualTools" class="hidden text-xs space-y-1"><div id="tkbManualHint" class="font-bold text-indigo-700"></div><div class="flex flex-wrap items-center gap-2"><label>Số cột ngày <select id="tkbManualDays" class="border rounded p-1"><option value="5">5 (T2–T6)</option><option value="6">6 (T2–T7)</option></select></label><button type="button" onclick="tkbBeginManual()">Chọn lại vùng</button><button type="button" id="tkbRunManual" onclick="tkbRunManual()" disabled class="bg-indigo-600 text-white">Quét vùng chọn</button></div></div>
          <div id="tkbCellInfo" class="hidden text-xs"><strong id="tkbCellLabel"></strong><div id="tkbCellRaw" class="text-slate-600"></div><canvas id="tkbSelectedCrop" class="hidden"></canvas></div>
        </section>
        <section>
          <div class="flex flex-wrap items-center gap-2 text-xs"><label for="tkbPreviewEffectiveDate" class="font-bold">Hiệu lực</label><input id="tkbPreviewEffectiveDate" type="date" class="border rounded-md p-1 font-bold"><span id="tkbPreviewDateSource" class="text-slate-500"></span></div>
          <div id="tkbAIWarnings" class="hidden"></div>
          <div class="flex flex-wrap items-center gap-2 text-xs"><strong id="tkbReviewCount">Chưa có kết quả</strong><button type="button" id="tkbNextFlag" onclick="tkbNextFlag()" disabled>Ô cần kiểm tra tiếp theo</button></div>
          <div class="flex flex-wrap items-center gap-1 text-xs"><label for="tkbQuickSubject">Chọn môn nhanh</label><select id="tkbQuickSubject" onchange="tkbSetSubject(this)" class="border rounded p-1" disabled><option value="">Chọn môn cho ô đang chọn</option><option value="__blank">Xóa nội dung ô</option><option>Toán</option><option>Ngữ văn</option><option>Tiếng Anh</option><option>Vật lí</option><option>Hóa học</option><option>Sinh học</option><option>Lịch sử</option><option>Địa lí</option><option>Tin học</option><option>Công nghệ</option><option>GDTC</option><option>GDQP&AN</option><option>GDKT&PL</option><option>HĐTN-HN</option><option>GDĐP</option><option>Chào cờ</option><option>Sinh hoạt</option><option>Âm nhạc</option><option>Mĩ thuật</option></select><button type="button" id="tkbVerifyCell" onclick="tkbVerifyCell()" disabled>Đã kiểm tra ô</button></div>
          <div id="tkbResultScroll" class="tkb-review-scroll"><table id="tkbAIReviewTable"></table></div>
        </section>
      </div>
      <div id="tkbReviewFooter"><button type="button" id="tkbManualButton" onclick="tkbBeginManual()" disabled>Chọn vùng bảng</button><button type="button" id="tkbRescanButton" onclick="tkbRescan()" disabled>Quét lại</button><button type="button" onclick="closeTKBAIReview()">Hủy</button><button type="button" id="tkbApplyButton" onclick="applyTKBAIReview()" disabled class="bg-indigo-700 text-white">Áp dụng bản nháp</button></div>
    </div>
  </div>
`;

export default function FullAppPage() {
  useEffect(() => {
    if (window.__MRVY_INITIALIZED__) return;
    window.__MRVY_INITIALIZED__ = true;

    // 1. Cầu nối giả lập google.script.run gọi thẳng vào Server Actions của Next.js
    const createRunner = (onSuccess, onFailure) =>
      new Proxy(
        {},
        {
          get(_, prop) {
            if (prop === 'withSuccessHandler') return (fn) => createRunner(fn, onFailure);
            if (prop === 'withFailureHandler') return (fn) => createRunner(onSuccess, fn);
            return (...args) => {
              if (typeof actions[prop] === 'function') {
                actions[prop](...args)
                  .then((res) => {
                    if (onSuccess) onSuccess(res);
                  })
                  .catch((err) => {
                    if (onFailure) onFailure(err);
                    else console.error(err);
                  });
              }
            };
          },
        }
      );

    window.google = { script: { run: createRunner(null, null) } };

    // 2. Toàn bộ biến trạng thái & logic từ Index.html gốc
    function getAuthToken() { return localStorage.getItem('authToken') || sessionStorage.getItem('authToken') || ''; }
    let currentUser = null;
    let groupViewer = null;
    function groupScope() {
      const r = String(groupViewer?.role || '').toLowerCase();
      const full = r === 'admin' || r === 'lopphokyluat' || r.includes('kỷ luật') || r.includes('trật tự') || r.includes('ky luat') || r.includes('trat tu');
      return !full && groupViewer?.isToTruong === true && groupViewer.toSo ? Number(groupViewer.toSo) : null;
    }
    function bonusGroupScope() {
      const r=String(groupViewer?.role||'').toLowerCase();
      const full=r==='admin'||r==='lopphohoctap'||r.includes('học tập')||r.includes('hoc tap');
      return !full&&groupViewer?.isToTruong&&groupViewer.toSo?Number(groupViewer.toSo):null;
    }
    function updateGroupRoleDisplay() {
      if (!currentUser) return;
      const raw = groupViewer?.role || currentUser.role || 'STUDENT';
      const labels = {loppholaodong:'Lớp phó lao động',lopphovannghe:'Lớp phó văn nghệ'};
      const base = labels[String(raw).toLowerCase()] || raw;
      const label = groupViewer?.isToTruong ? (base.toLowerCase() === 'student' ? '' : base + ' · ') + 'Tổ trưởng ' + groupViewer.toSo : base;
      ['userRoleBadge', 'userRoleBadgeMobile'].forEach(id => { const el = document.getElementById(id); if (el) el.innerText = label; });
    }
    let appData = {
      students: [], tasks: [], bonusPoints: [], violations: [], funds: [],
      tkbData: { grid: [], notes: { truong: [], nha: [] }, effectiveDate: '' },
      appConfig: { logoUrl: '', brandTitle: 'MR Vy', brandSub: 'Hệ thống quản lý', headerSlogan: '10A4 - Đoàn Kết - Học Tốt' }
    };
    let currentLogoBase64 = '';
    let currentBonusSubView = 'summary';
    let currentVpSubView = 'summary';
    let isAllLuckyPoolSelected = true;
    let seatState = [];
    let seatView = 'student';
    let seatCols = 4, seatRows = 6, seatSaved = null, seatReady = false, seatDirty = false, seatSaving = false, seatEpoch = 0, seatReadFloor = 0, seatRequestSeq = 0, seatAppliedSeq = 0;
    let isAllSelected = false;
    let editingTaskId = null;
    let isAllBonusSelected = false;
    let isAllVpSelected = false;

    const DEFAULT_VP_PRESETS = {
  "TRU": [
    {
      "name": "Nghỉ học không phép",
      "score": -4
    },
    {
      "name": "Vắng mặt 10 phút đầu giờ (trừ hoạt động của trường)",
      "score": -10
    },
    {
      "name": "Đi trễ (kể cả chào cờ sau 6h55)",
      "score": -10
    },
    {
      "name": "Không mang logo, phù hiệu, huy hiệu Đoàn",
      "score": -6
    },
    {
      "name": "Nói tục, chửi thề",
      "score": -10
    },
    {
      "name": "Trốn tiết (không vào lớp, ở căn tin trong giờ học)",
      "score": -20
    },
    {
      "name": "Vi phạm quy chế thi cử / Không lễ phép với thầy cô",
      "score": -50
    },
    {
      "name": "Vi phạm nề nếp chào cờ / Tập thể dục giữa giờ",
      "score": -10
    },
    {
      "name": "Trang điểm, sơn móng, nhuộm tóc, sai giày dép / Đạp quai hậu",
      "score": -10
    },
    {
      "name": "Sử dụng điện thoại trong giờ ra chơi",
      "score": -10
    },
    {
      "name": "Sai đồng phục / Không tham gia lễ, sinh hoạt theo quy định",
      "score": -5
    },
    {
      "name": "Đánh nhau / Chất kích thích, gây nghiện / Cờ bạc",
      "score": -50
    },
    {
      "name": "Mất trật tự ảnh hưởng lớp khác (nói chuyện trong giờ học)",
      "score": -30
    },
    {
      "name": "Học sinh vi phạm được ghi trong sổ đầu bài",
      "score": -20
    },
    {
      "name": "Làm bẩn lớp, xả rác trong và ngoài lớp",
      "score": -5
    },
    {
      "name": "Không vệ sinh bảng, bục giảng, bàn ghế giáo viên",
      "score": -5
    },
    {
      "name": "Không tắt đèn, quạt trước khi ra về hoặc chào cờ",
      "score": -10
    },
    {
      "name": "Lấy sổ sao đỏ trễ sau 6h50",
      "score": -10
    },
    {
      "name": "Sao đỏ không trực",
      "score": -100
    },
    {
      "name": "Nộp sổ trực trễ quy định (trước 9h thứ Bảy)",
      "score": -50
    },
    {
      "name": "Sao đỏ điểm danh sai / Không điểm danh",
      "score": -20
    },
    {
      "name": "Không tham gia hoạt động bắt buộc",
      "score": -15
    },
    {
      "name": "Không hoàn thành NV",
      "score": -1
    },
    {
      "name": "Khác... (Tự nhập điểm & ghi chú)",
      "score": 0
    }
  ],
  "CONG": [
    {
      "name": "Hoạt động phong trào – Giải Nhất",
      "score": 30
    },
    {
      "name": "Hoạt động phong trào – Giải Nhì",
      "score": 20
    },
    {
      "name": "Hoạt động phong trào – Giải Ba",
      "score": 10
    },
    {
      "name": "Hoạt động phong trào – Giải Khuyến khích",
      "score": 5
    },
    {
      "name": "Khác... (Tự nhập điểm & ghi chú)",
      "score": 0
    }
  ]
};

    let VP_PRESETS = structuredClone(DEFAULT_VP_PRESETS);

    const subjectColorPalette = [
      { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' }, // 1. Xanh dương đậm (Toán)
      { bg: '#fce7f3', text: '#be185d', border: '#f9a8d4' }, // 2. Hồng sen (Ngữ văn)
      { bg: '#fef3c7', text: '#b45309', border: '#fcd34d' }, // 3. Vàng hổ phách (Tiếng Anh)
      { bg: '#e0e7ff', text: '#4338ca', border: '#a5b4fc' }, // 4. Chàm Indigo (Vật lí)
      { bg: '#dcfce7', text: '#15803d', border: '#86efac' }, // 5. Xanh lá cây (Hóa học)
      { bg: '#ccfbf1', text: '#0f766e', border: '#5eead4' }, // 6. Xanh ngọc lục bảo (Sinh học)
      { bg: '#ffedd5', text: '#c2410c', border: '#fdba74' }, // 7. Cam đất (Lịch sử)
      { bg: '#e0f2fe', text: '#0369a1', border: '#7dd3fc' }, // 8. Xanh da trời (Địa lí)
      { bg: '#f3e8ff', text: '#7e22ce', border: '#d8b4fe' }, // 9. Tím Huế (GDKT&PL)
      { bg: '#fae8ff', text: '#a21caf', border: '#f0abfc' }, // 10. Tím hồng Fuchsia (Công nghệ)
      { bg: '#cffafe', text: '#0e7490', border: '#67e8f9' }, // 11. Xanh Cyan (Tin học)
      { bg: '#ecfccb', text: '#3f6212', border: '#bef264' }, // 12. Xanh cốm Lime (GDTC)
      { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7' }, // 13. Xanh rêu quân đội (GDQP&AN)
      { bg: '#ffe4e6', text: '#e11d48', border: '#fda4af' }, // 14. Đỏ hồng Rose (HĐTN-HN)
      { bg: '#fef9c3', text: '#854d0e', border: '#fde047' }, // 15. Vàng chanh (GDĐP)
      { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' }, // 16. Đỏ cờ (Chào cờ)
      { bg: '#ede9fe', text: '#5b21b6', border: '#c4b5fd' }, // 17. Tím Violet (Sinh hoạt)
      { bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' }, // 18. Xám bạc
      { bg: '#f5d0fe', text: '#86198f', border: '#e879f9' }, // 19. Tím sẫm
      { bg: '#fed7aa', text: '#9a3412', border: '#fb923c' }  // 20. Nâu cam
    ];

    // Map cố định mỗi môn 1 màu riêng biệt để không bao giờ trùng nhau
    const fixedSubjectColors = {
      'toán': subjectColorPalette[0],
      'toán học': subjectColorPalette[0],
      'ngữ văn': subjectColorPalette[1],
      'văn': subjectColorPalette[1],
      'tiếng anh': subjectColorPalette[2],
      'ngoại ngữ': subjectColorPalette[2],
      'vật lí': subjectColorPalette[3],
      'vật lý': subjectColorPalette[3],
      'hóa học': subjectColorPalette[4],
      'sinh học': subjectColorPalette[5],
      'lịch sử': subjectColorPalette[6],
      'địa lí': subjectColorPalette[7],
      'địa lý': subjectColorPalette[7],
      'gdkt&pl': subjectColorPalette[8],
      'công nghệ': subjectColorPalette[9],
      'tin học': subjectColorPalette[10],
      'gdtc': subjectColorPalette[11],
      'giáo dục thể chất': subjectColorPalette[11],
      'gdqp&an': subjectColorPalette[12],
      'hđtn-hn': subjectColorPalette[13],
      'gdđp': subjectColorPalette[14],
      'chào cờ': subjectColorPalette[15],
      'chaoco': subjectColorPalette[15],
      'sinh hoạt': subjectColorPalette[16]
    };

    
    const tkbRowsConfig = [
      { type: 'header', label: '▼ BUỔI SÁNG (TRƯỜNG)', bg: '#e0f2fe', color: '#0369a1' },
      { id: 'S1', label: 'T1: 7h-7h45' },
      { id: 'S2', label: 'T2: 7h50-8h35' },
      { id: 'S3', label: 'T3: 9h-9h45' },
      { id: 'S4', label: 'T4: 9h50-10h35' },
      { id: 'S5', label: 'T5: 10h40-11h25' },
      { type: 'header', label: '▼ BUỔI CHIỀU (TRƯỜNG)', bg: '#fef3c7', color: '#92400e' },
      { id: 'C1', label: 'T1: 1h30-2h15' },
      { id: 'C2', label: 'T2: 2h20-3h05' },
      { id: 'C3', label: 'T3: 3h10-3h55' },
      { id: 'C4', label: 'T4: 4h-4h45' }
    ];

    window.applyLoggedInState = function(user, token) {
      localStorage.setItem('authToken', token);
      localStorage.setItem('savedUser', JSON.stringify(user));
      sessionStorage.setItem('authToken', token);
      currentUser = user;
      groupViewer = null;
      resetSeatSession();

      document.getElementById('loginSection').classList.add('hidden');
      document.getElementById('dashboardSection').classList.remove('hidden');
      
      document.getElementById('userDisplayName').innerText = currentUser.hoTen;
      document.getElementById('userRoleBadge').innerText = currentUser.role;
      
      const uMob = document.getElementById('userDisplayNameMobile');
      const rMob = document.getElementById('userRoleBadgeMobile');
      if (uMob) uMob.innerText = currentUser.hoTen;
      if (rMob) rMob.innerText = currentUser.role;
      
      window.checkRoleAccess();
      window.loadData();
    };

    window.handleLogin = function() {
      const u = document.getElementById('loginUsername').value.trim();
      const p = document.getElementById('loginPassword').value.trim();
      if (!u || !p) { alert('Vui lòng nhập đầy đủ tên đăng nhập & mật khẩu!'); return; }

      const btn = document.getElementById('btnLoginSubmit');
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang vào...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Đăng Nhập';
        btn.disabled = false;
        if (res.success) {
          window.applyLoggedInState(res.user, res.token);
        } else {
          alert(res.message);
        }
      }).loginUser(u, p);
    };

    window.handleLogout = function() {
      localStorage.removeItem('authToken');
      localStorage.removeItem('savedUser');
      if (currentUser) localStorage.removeItem('mrvy_fastCache:' + currentUser.username);
      sessionStorage.removeItem('authToken');
      currentUser = null;
      groupViewer = null;
      resetHomeroom();
      resetSeatSession();
      appData = { students: [], tasks: [], bonusPoints: [], violations: [], funds: [], tkbData: { grid: [], notes: { truong: [], nha: [] }, effectiveDate: '' }, appConfig: {} };
      localStorage.removeItem('mrvy_fastCache');
      window.switchTab('tkb');
      document.querySelectorAll('.tab-content tbody, #taskList, #fundCollectionList').forEach(el => { el.innerHTML = ''; });
      document.getElementById('dashboardSection').classList.add('hidden');
      document.getElementById('loginSection').classList.remove('hidden');
      document.getElementById('loginPassword').value = '';
    };

    window.checkRoleAccess = function() {
      const r = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
      const isAdmin = (r === 'admin');
      const isLopTruong = (r === 'loptruong' || r.includes('lớp trưởng') || r.includes('lop truong'));
      const isBiThu = (r === 'bithu' || r.includes('bí thư') || r.includes('bi thu'));
      const isHocTap = (r === 'lopphohoctap' || r.includes('học tập') || r.includes('hoc tap'));
      const isKyLuat = (r === 'lopphokyluat' || r.includes('kỷ luật') || r.includes('ky luat') || r.includes('trật tự') || r.includes('trat tu'));
      const isThuQuy = (r === 'thuquy' || r.includes('thủ quỹ') || r.includes('thu quy'));

      const navThongTin = document.getElementById('nav-thongtin');
      if (navThongTin) navThongTin.classList.toggle('hidden', !isAdmin);

      ['btnPasteTKB', 'btnScanTKB', 'btnSaveSchedule', 'btnAddNoteTruong', 'btnAddNoteNha'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !(isAdmin || isHocTap));
      });

      const bonusButton=document.getElementById('btnAddBonus');
      if(bonusButton)bonusButton.classList.toggle('hidden',!(isAdmin||isHocTap||bonusGroupScope()));
      ['nav-homeroom','bnav-homeroom'].forEach(id=>document.getElementById(id).classList.toggle('hidden',!hrCanAccess()));
      if(!hrCanAccess()&&!document.getElementById('tab-homeroom').classList.contains('hidden'))window.switchTab('tkb');
      const btnTask = document.getElementById('btnAddTask');
      if (btnTask) btnTask.classList.toggle('hidden', !(isAdmin || isLopTruong || isBiThu));

      const fullVp = isAdmin || isKyLuat;
      const addVp = document.getElementById('btnAddViolation');
      if (addVp) addVp.classList.toggle('hidden', !(fullVp || groupScope()));
      ['btnConfigVp', 'btnVpConfigInModal'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !fullVp);
      });
      updateGroupRoleDisplay();

      ['luckyDrawControl', 'btnGenerateSeating'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !(isAdmin || isLopTruong));
      });

      updateSeatControls();

      ['btnAddFundThu', 'btnAddFundChi', 'btnAddFundThuong'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !(isAdmin || isThuQuy));
      });
    };

    window.renderAllViews = function(data) {
      if (!data) return;
      // Giữ lại ảnh nền đăng nhập cũ nếu gói tải nhanh đã lược bỏ loginBgUrl
      const oldLoginBg = appData?.appConfig?.loginBgUrl || '';
      appData = data;
      if (appData.appConfig && !appData.appConfig.loginBgUrl && oldLoginBg) {
        appData.appConfig.loginBgUrl = oldLoginBg;
      }
      if (data.viewer) VP_PRESETS = data.vpPresets || structuredClone(DEFAULT_VP_PRESETS);

      // 1. Ưu tiên vẽ Thời Khóa Biểu và Ghi chú NGAY LẬP TỨC đầu tiên
      window.renderTKBTable();
      window.renderNotes();
      window.applyAppConfig(appData.appConfig);

      const elAdmMail = document.getElementById('cfgAdminEmail');
      if (elAdmMail) elAdmMail.value = data.adminEmail || '';

      // 2. Các bảng ở tab ẩn phía sau đẩy sang nhịp kế tiếp để không làm khựng màn hình TKB
      setTimeout(() => {
        window.renderStudentsForModal();
        window.renderTasks();
        window.renderBonusView();
        window.renderViolationsView();
        window.renderFunds();
        window.renderStudentManagerTable();
        window.renderLuckyStudentPool();
        window.renderSeatingDOM();
      }, 10);
    };

    window.loadData = function() {
      const today = new Date();
      const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
      const dateStr = `${days[today.getDay()]}, ${today.getDate()}/${today.getMonth()+1}`;

      const dtPC = document.getElementById('currentDateBadge');
      const dtMob = document.getElementById('currentDateBadgeMobile');
      if (dtPC) dtPC.innerText = dateStr;
      if (dtMob) dtMob.innerText = dateStr;

      // HIỂN THỊ TỨC THÌ (0.05 GIÂY): Nếu máy đã có bản lưu gần nhất, vẽ ngay lập tức không cần chờ mạng!
      try {
        const cachedStr = localStorage.getItem('mrvy_fastCache:' + currentUser?.username);
        localStorage.removeItem('mrvy_fastCache');
        if (cachedStr && (!appData.tkbData || !appData.tkbData.grid || appData.tkbData.grid.length === 0)) {
          const cachedData = JSON.parse(cachedStr);
          if (cachedData && cachedData.tkbData) {
            window.renderAllViews({ ...appData, tkbData: cachedData.tkbData, appConfig: cachedData.appConfig || appData.appConfig });
          }
        }
      } catch (e) {}

      // Đồng bộ dữ liệu mới nhất từ Supabase ở chế độ nhẹ (không tải lại ảnh nền nặng)
      const requestToken = getAuthToken();
      const seatSeq = ++seatRequestSeq;
      window.google.script.run.withSuccessHandler(data => {
        if (!data || !currentUser || getAuthToken() !== requestToken) return;
        groupViewer = data.viewer || null;
        if (groupViewer?.role) currentUser.role = groupViewer.role;
        window.checkRoleAccess();
        window.renderAllViews(data);
        receiveSeatingPlan(data, seatSeq);
        try {
          localStorage.setItem('mrvy_fastCache:' + currentUser.username, JSON.stringify({ tkbData: data.tkbData, appConfig: data.appConfig }));
        } catch (e) {}
      }).getInitialData(requestToken, false);
    };

   let currentLoginBgBase64 = '';

    window.applyAppConfig = function(cfg) {
      if (!cfg) return;
      const logo = cfg.logoUrl || 'https://ui-avatars.com/api/?name=MV&background=10b981&color=fff';
      const loginBg = cfg.loginBgUrl || '';
      const title = cfg.brandTitle || "MR Vy";
      const sub = cfg.brandSub || "Hệ thống quản lý";
      const slogan = cfg.headerSlogan || "10A4 - Đoàn Kết - Học Tốt";

      ['topbarAvatarImg', 'cfgLogoPreview'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.src = logo;
      });

      const loginSec = document.getElementById('loginSection');
      if (loginSec) {
        if (loginBg) {
          loginSec.style.backgroundImage = `url('${loginBg}')`;
        } else {
          loginSec.style.backgroundImage = 'none';
        }
      }

      const bgPrev = document.getElementById('cfgLoginBgPreview');
      if (bgPrev) {
        bgPrev.src = loginBg || 'https://placehold.co/600x400/e2e8f0/64748b?text=Chua+co+anh+nen';
      }

      ['loginBrandTitle', 'topbarBrandTitle'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = title;
      });
      ['loginBrandSub', 'topbarBrandSub'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = sub;
      });

      const elTopSlogan = document.getElementById('topbarSloganText');
      const elMobSlogan = document.getElementById('mobileSloganText');
      if (elTopSlogan) elTopSlogan.innerHTML = `<i class="fa-solid fa-star text-amber-400 text-xs"></i> ${slogan} <i class="fa-solid fa-star text-amber-400 text-xs"></i>`;
      if (elMobSlogan) elMobSlogan.innerText = `🌟 ${slogan} 🌟`;

      const elInputUrl = document.getElementById('cfgLogoUrl');
      const elInputBgUrl = document.getElementById('cfgLoginBgUrl');
      const elInputTitle = document.getElementById('cfgBrandTitle');
      const elInputSub = document.getElementById('cfgBrandSub');
      const elInputSlogan = document.getElementById('cfgHeaderSlogan');
      if (elInputUrl) elInputUrl.value = (cfg.logoUrl && !cfg.logoUrl.startsWith('data:image/')) ? cfg.logoUrl : '';
      if (elInputBgUrl) elInputBgUrl.value = (cfg.loginBgUrl && !cfg.loginBgUrl.startsWith('data:image/')) ? cfg.loginBgUrl : '';
      if (elInputTitle) elInputTitle.value = title;
      if (elInputSub) elInputSub.value = sub;
      if (elInputSlogan) elInputSlogan.value = slogan;
    };

    window.previewLogoFile = function(input) {
      if (input.files && input.files[0]) {
        const file = input.files[0];
        const reader = new FileReader();
        reader.onload = function(e) {
          const img = new Image();
          img.onload = function() {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const size = 160;
            canvas.width = size;
            canvas.height = size;
            ctx.drawImage(img, 0, 0, size, size);
            currentLogoBase64 = canvas.toDataURL('image/jpeg', 0.85);
            document.getElementById('cfgLogoPreview').src = currentLogoBase64;
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      }
    };

    window.previewLoginBgFile = function(input) {
      if (input.files && input.files[0]) {
        const file = input.files[0];
        const reader = new FileReader();
        reader.onload = function(e) {
          const img = new Image();
          img.onload = function() {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const maxW = 1600;
            const scale = img.width > maxW ? (maxW / img.width) : 1;
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            currentLoginBgBase64 = canvas.toDataURL('image/jpeg', 0.82);
            document.getElementById('cfgLoginBgPreview').src = currentLoginBgBase64;
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      }
    };

    window.saveBrandSettings = function() {
      const title = document.getElementById('cfgBrandTitle').value.trim();
      const sub = document.getElementById('cfgBrandSub').value.trim();
      const slogan = document.getElementById('cfgHeaderSlogan').value.trim();
      const adminEmail = document.getElementById('cfgAdminEmail') ? document.getElementById('cfgAdminEmail').value.trim() : '';

      let logoUrl = document.getElementById('cfgLogoUrl').value.trim();
      if (currentLogoBase64) logoUrl = currentLogoBase64;
      else if (!logoUrl && appData.appConfig.logoUrl) logoUrl = appData.appConfig.logoUrl;

      let loginBgUrl = document.getElementById('cfgLoginBgUrl') ? document.getElementById('cfgLoginBgUrl').value.trim() : '';
      if (currentLoginBgBase64) loginBgUrl = currentLoginBgBase64;
      else if (!loginBgUrl && appData.appConfig.loginBgUrl) loginBgUrl = appData.appConfig.loginBgUrl;

      const configObj = {
        brandTitle: title,
        brandSub: sub,
        headerSlogan: slogan,
        logoUrl: logoUrl,
        loginBgUrl: loginBgUrl,
        adminEmail: adminEmail
      };

      const btn = document.getElementById('btnSaveBrand');
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu Cài Đặt Giao Diện';
        btn.disabled = false;
        if (res.success) {
          alert('Đã lưu cài đặt giao diện & ảnh nền thành công!');
          window.loadData();
        } else alert('Lỗi: ' + res.message);
      }).saveAppConfig(configObj, getAuthToken());
    };

    window.renderStudentManagerTable = function() {
      const tbody = document.getElementById('studentManagerTableBody');
      if (!tbody) return;
      if (String(currentUser?.role || '').toLowerCase() !== 'admin') { tbody.innerHTML = ''; return; }
      const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const roleNames = {student:'Học sinh',loptruong:'Lớp trưởng',bithu:'Bí thư',lopphohoctap:'LP học tập',lopphokyluat:'LP kỷ luật',loppholaodong:'LP lao động',lopphovannghe:'LP văn nghệ',thuquy:'Thủ quỹ'};
      tbody.innerHTML = appData.students.map((s, idx) => {
        const role = String(s.role || 'STUDENT').toLowerCase();
        const roleText = role === 'student' && s.isToTruong ? 'Tổ trưởng' : (roleNames[role] || s.role || 'Học sinh');
        return `
        <tr class="transition" data-group="${esc(s.toSo || '')}" data-student-index="${idx}">
          <td class="font-bold text-slate-400"><input type="checkbox" class="group-student-select" data-index="${idx}" aria-label="Chọn ${esc(s.hoTen)}" ${s.isToTruong ? 'disabled title="Bỏ chức danh tổ trưởng trước khi chuyển tổ"' : ''}> ${idx + 1}</td>
          <td class="student-name-cell"><button type="button" class="student-name-button" title="Sửa thông tin học sinh">${esc(s.hoTen)}</button><span class="student-sub">${esc(s.maHS)}</span></td>
          <td class="student-team-cell font-bold">${s.toSo ? 'Tổ ' + esc(s.toSo) : '—'}</td>
          <td class="student-role-cell"><span class="font-semibold ${role === 'student' && !s.isToTruong ? 'text-slate-600' : 'text-emerald-800'}">${esc(roleText)}</span>${s.isToTruong && role !== 'student' ? '<span class="student-sub">Tổ trưởng</span>' : ''}</td>
          <td><span>${esc(s.gioiTinh || '—')}</span><span class="student-sub">${esc(s.ngaySinh || '—')}</span></td>
          <td class="student-contact-cell"><span class="text-blue-700">HS: ${esc(s.soHS || '—')}</span><span class="student-sub">PH: ${esc(s.soPH || '—')}</span></td>
          <td class="student-email-cell text-slate-600">${esc(s.email || '—')}</td>
        </tr>`;
      }).join('');
      tbody.onclick = event => {
        const row = event.target.closest('tr[data-student-index]');
        if (!row || !tbody.contains(row) || event.target.closest('input, select, label, a') || event.target.closest('td:first-child')) return;
        const student = appData.students[Number(row.dataset.studentIndex)];
        if (student) window.openEditStudentModal(student.maHS);
      };
      document.getElementById('groupSelectAll').checked = false;
      const assigned = appData.students.filter(s => s.toSo).length;
      const leaders = appData.students.filter(s => s.isToTruong).length;
      document.getElementById('groupSummary').textContent = assigned + '/' + appData.students.length + ' đã phân tổ · ' + leaders + ' tổ trưởng';
      window.filterStudentTable();
    };

    window.selectGroupStudents = function(checked) {
      document.querySelectorAll('#studentManagerTableBody tr').forEach(row => {
        const cb = row.querySelector('.group-student-select');
        if (cb && !cb.disabled && row.style.display !== 'none') cb.checked = checked;
      });
    };
    window.assignSelectedGroups = async function() {
      const ids = [...document.querySelectorAll('.group-student-select:checked:not(:disabled)')].map(cb => appData.students[Number(cb.dataset.index)]?.maHS).filter(Boolean);
      if (!ids.length) return alert('Hãy chọn học sinh cần phân tổ.');
      const value = document.getElementById('groupAssignValue').value;
      const btn = document.getElementById('btnAssignGroups');
      if (!confirm('Phân ' + ids.length + ' học sinh vào ' + (value ? 'tổ ' + value : 'nhóm chưa phân tổ') + '?')) return;
      btn.disabled = true;
      try {
        const res = await actions.assignStudentGroups(ids, value, getAuthToken());
        if (!res.success) alert(res.message);
        window.loadData();
      } catch (e) { alert(e.message || 'Không lưu được phân tổ.'); }
      finally { btn.disabled = false; }
    };
    window.filterStudentTable = function() {
      const group = document.getElementById('groupFilter').value;
      const keyword = document.getElementById('searchStudentInput').value.toLowerCase().trim();
      const rows = document.querySelectorAll('#studentManagerTableBody tr');
      rows.forEach(r => {
        const student = appData.students[Number(r.dataset.studentIndex)];
        const text = (r.textContent + " " + (student?.role || "")).toLowerCase();
        r.style.display = text.includes(keyword) && (group === 'all' || r.dataset.group === group) ? '' : 'none';
        if (r.style.display === 'none') { const cb = r.querySelector('.group-student-select'); if (cb) cb.checked = false; }
      });
    };

    window.openEditStudentModal = function(maHS) {
      if (String(currentUser?.role || '').toLowerCase() !== 'admin') return;
      const s = appData.students.find(x => x.maHS === maHS);
      if (!s) return;
      document.getElementById('edStudentMaHS').value = s.maHS;
      document.getElementById('edStudentHoTen').value = s.hoTen;
      document.getElementById('edStudentPass').value = s.password === '••••••' ? '' : s.password;
      document.getElementById('edStudentGioiTinh').value = s.gioiTinh || 'Nữ';
      document.getElementById('edStudentNgaySinh').value = s.ngaySinh || '';
      document.getElementById('edStudentSoHS').value = s.soHS || '';
      document.getElementById('edStudentSoPH').value = s.soPH || '';
      document.getElementById('edStudentEmail').value = s.email || '';
      document.getElementById('edStudentRole').value = s.role || 'STUDENT';
      document.getElementById('edStudentGroup').value = s.toSo || '';
      document.getElementById('edStudentGroupLeader').checked = !!s.isToTruong;
      document.getElementById('editStudentModal').classList.remove('hidden');
      document.getElementById('editStudentBody').scrollTop = 0;
    };

    window.closeEditStudentModal = function() {
      document.getElementById('editStudentModal').classList.add('hidden');
    };

    window.submitEditStudent = function() {
      const obj = {
        maHS: document.getElementById('edStudentMaHS').value,
        hoTen: document.getElementById('edStudentHoTen').value.trim(),
        password: document.getElementById('edStudentPass').value.trim(),
        gioiTinh: document.getElementById('edStudentGioiTinh').value,
        ngaySinh: document.getElementById('edStudentNgaySinh').value.trim(),
        soHS: document.getElementById('edStudentSoHS').value.trim(),
        soPH: document.getElementById('edStudentSoPH').value.trim(),
        email: document.getElementById('edStudentEmail').value.trim(),
        role: document.getElementById('edStudentRole').value,
        toSo: document.getElementById('edStudentGroup').value,
        isToTruong: document.getElementById('edStudentGroupLeader').checked
      };
      if (obj.isToTruong && !obj.toSo) return alert('Hãy chọn tổ trước.');

      const btn = document.getElementById('btnSubmitEditStudent');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Lưu thay đổi';
        btn.disabled = false;
        if (res.success) {
          window.closeEditStudentModal();
          window.loadData();
        } else alert('Lỗi: ' + res.message);
      }).withFailureHandler(err => {
        btn.innerText = 'Lưu thay đổi';
        btn.disabled = false;
        alert(err?.message || 'Không lưu được thông tin học sinh.');
      }).updateStudentAccount(obj, getAuthToken());
    };

    window.switchTab = function(tabId) {
      if(tabId==='homeroom'&&!hrCanAccess())return;
      if(tabId==='homeroom'&&!hrData&&!hrBusy)window.loadHomeroom();
      document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
      const activeContent = document.getElementById('tab-' + tabId);
      if (activeContent) activeContent.classList.remove('hidden');
      
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active-nav-btn'));
      const activeBtn = document.getElementById('nav-' + tabId);
      if (activeBtn) activeBtn.classList.add('active-nav-btn');

      document.querySelectorAll('.bnav-btn').forEach(b => {
        b.classList.remove('text-emerald-600', 'text-blue-600', 'text-amber-500', 'text-red-500', 'text-purple-600', 'text-indigo-600', 'font-extrabold');
        b.classList.add('text-slate-400');
      });

      const activeBnav = document.getElementById('bnav-' + tabId);
      if (activeBnav) {
        activeBnav.classList.remove('text-slate-400');
        let colorClass = 'text-emerald-600';
        if (tabId === 'overview') colorClass = 'text-blue-600';
        if (tabId === 'bonus') colorClass = 'text-amber-500';
        if (tabId === 'violation') colorClass = 'text-red-500';
        if (tabId === 'lucky') colorClass = 'text-purple-600';
        if (tabId === 'fund') colorClass = 'text-indigo-600';
        activeBnav.classList.add(colorClass, 'font-extrabold');
      }
    };

    window.openChangePassModal = function() {
      document.getElementById('cpOldPass').value = '';
      document.getElementById('cpNewPass').value = '';
      document.getElementById('cpConfirmPass').value = '';
      document.getElementById('changePassModal').classList.remove('hidden');
    };
    window.closeChangePassModal = function() {
      document.getElementById('changePassModal').classList.add('hidden');
    };

    window.submitChangePassword = function() {
      const oldP = document.getElementById('cpOldPass').value.trim();
      const newP = document.getElementById('cpNewPass').value.trim();
      const confP = document.getElementById('cpConfirmPass').value.trim();

      if (!oldP || !newP) { alert('Vui lòng nhập đầy đủ mật khẩu cũ và mới!'); return; }
      if (newP !== confP) { alert('Xác nhận mật khẩu mới không khớp!'); return; }

      const btn = document.getElementById('btnSubmitChangePass');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Lưu mật khẩu';
        btn.disabled = false;
        if (res.success) {
          alert('Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới.');
          window.closeChangePassModal();
        } else {
          alert('Lỗi: ' + res.message);
        }
      }).changeUserPassword(currentUser.username, oldP, newP, getAuthToken());
    };

   // ================= THỜI KHÓA BIỂU =================
    window.updateTKBEffectiveDate = function(value) {
      if (!appData.tkbData) appData.tkbData = { grid: [], notes: { truong: [], nha: [] } };
      appData.tkbData.effectiveDate = value || '';
      const display = document.getElementById('tkbEffectiveDateText');
      if (display) display.textContent = value ? value.split('-').reverse().join('/') : 'Chưa thiết lập';
      // Chỉ ghi vào dữ liệu nháp. Muốn lưu lên Supabase, bấm "Lưu Thay Đổi".
    };

    window.renderTKBTable = function() {
      const tbody = document.getElementById('tblFullTKBBody');
      if (!tbody) return;
      tbody.innerHTML = '';
      const r = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
      const canEditTKB = (r === 'admin' || r === 'lopphohoctap' || r.includes('học tập') || r.includes('hoc tap'));
      const effectiveText = document.getElementById('tkbEffectiveDateText');
      if (effectiveText) {
        const value = appData?.tkbData?.effectiveDate || '';
        effectiveText.textContent = value ? value.split('-').reverse().join('/') : 'Chưa thiết lập';
      }
      const effectiveInput = document.getElementById('tkbEffectiveDate');
      if (effectiveInput) {
        effectiveInput.value = appData?.tkbData?.effectiveDate || '';
        effectiveInput.disabled = !canEditTKB;
      }

      // 1. Tính ngày trong tuần hiện tại (Thứ 2 -> Chủ Nhật) và xác định cột ngày hôm nay (0 = Thứ 2 ... 6 = CN)
      const now = new Date();
      const jsDay = now.getDay(); // 0 là CN, 1..6 là T2..T7
      const todayColIdx = jsDay - 1;
      const monday = new Date(now);
      monday.setDate(now.getDate() - (jsDay === 0 ? 6 : todayColIdx));

      const dayNames = ['THỨ 2', 'THỨ 3', 'THỨ 4', 'THỨ 5', 'THỨ 6', 'THỨ 7'];
      const thead = document.getElementById('tblFullTKBHead');
      if (thead) {
        let headColsHtml = `<th class="p-2.5 border border-slate-600 w-24 bg-[#19376D] align-middle">CA / GIỜ</th>`;
        for (let d = 0; d < 6; d++) {
          const curDate = new Date(monday);
          curDate.setDate(monday.getDate() + d);
          const dd = String(curDate.getDate()).padStart(2, '0');
          const mm = String(curDate.getMonth() + 1).padStart(2, '0');
          const isToday = (d === todayColIdx);

          headColsHtml += `
            <th class="p-2 border border-slate-600 min-w-[100px] ${isToday ? 'bg-[#0f2952] ring-2 ring-inset ring-emerald-400' : 'bg-[#19376D]'}">
              <div class="font-extrabold text-xs tracking-wide ${isToday ? 'text-emerald-300' : 'text-white'}">${dayNames[d]}</div>
              <div class="text-[11px] font-medium ${isToday ? 'text-emerald-200' : 'text-slate-300'} mt-0.5">${dd}/${mm}</div>
            </th>
          `;
        }
        thead.innerHTML = `<tr>${headColsHtml}</tr>`;
      }

      // 2. Gán màu riêng biệt cho từng môn học (không trùng nhau)
      const subjectColorMap = {};
      const usedPaletteIndices = new Set();

      // Đánh dấu các màu cố định đã được sử dụng
      Object.values(fixedSubjectColors).forEach(colObj => {
        const idx = subjectColorPalette.indexOf(colObj);
        if (idx !== -1) usedPaletteIndices.add(idx);
      });

      let dynamicColorIdx = 0;
      (appData.tkbData.grid || []).forEach(row => {
        (row.cols || []).slice(0, 6).forEach(cellText => {
          if (cellText) {
            const firstLine = String(cellText).split('\n')[0].trim().toLowerCase();
            if (firstLine && !subjectColorMap[firstLine]) {
              if (fixedSubjectColors[firstLine]) {
                subjectColorMap[firstLine] = fixedSubjectColors[firstLine];
              } else {
                // Nếu là môn tự nhập mới ngoài danh sách, lấy màu tiếp theo chưa dùng
                while (usedPaletteIndices.has(dynamicColorIdx % subjectColorPalette.length) && usedPaletteIndices.size < subjectColorPalette.length) {
                  dynamicColorIdx++;
                }
                const chosen = subjectColorPalette[dynamicColorIdx % subjectColorPalette.length];
                subjectColorMap[firstLine] = chosen;
                usedPaletteIndices.add(dynamicColorIdx % subjectColorPalette.length);
                dynamicColorIdx++;
              }
            }
          }
        });
      });

      // 3. Render các hàng tiết học và tô màu cột ngày hiện tại giống hình mẫu
      tkbRowsConfig.forEach((cfg, cfgIdx) => {
        if (cfg.type === 'header') {
          tbody.innerHTML += `
            <tr style="background-color: ${cfg.bg}; color: ${cfg.color}; font-weight: 800;" class="text-[11px] uppercase tracking-wider">
              <td colspan="7" class="p-1.5 border border-slate-200 text-center">${cfg.label}</td>
            </tr>
          `;
        } else {
          let rowData = (appData.tkbData.grid || []).find(r => r.id === cfg.id) || { id: cfg.id, cols: ['', '', '', '', '', '', ''] };
          let cellsHtml = '';

          // Kiểm tra xem có phải dòng đầu hoặc dòng cuối của một buổi để bo viền xanh cột ngày hôm nay cho liền mạch
          const isFirstOfSession = (cfg.id === 'S1' || cfg.id === 'C1');
          const isLastOfSession = (cfg.id === 'S5' || cfg.id === 'C4');

          for (let d = 0; d < 6; d++) {
            const isToday = (d === todayColIdx);
            const rawContent = String(rowData.cols[d] || '');
            const lines = rawContent.split('\n').filter(l => l.trim() !== '');
            const mainText = lines[0] || '';
            const subLines = lines.slice(1);

            let cellStyle = 'background-color: transparent; color: #334155;';
            if (mainText.trim()) {
              const matchedColor = subjectColorMap[mainText.trim().toLowerCase()];
              if (matchedColor) {
                cellStyle = `background-color: ${matchedColor.bg}; color: ${matchedColor.text}; border: 1px solid ${matchedColor.border};`;
              }
            }

            let formattedDisplay = '';
            const safeTKB = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
            if (mainText) {
              formattedDisplay = `<div class="font-extrabold">${safeTKB(mainText)}</div>`;
              if (subLines.length > 0) {
                formattedDisplay += subLines.map(sl => `<span class="sub-line-red italic font-bold block text-red-600 text-[11px] leading-tight mt-0.5">${safeTKB(sl)}</span>`).join('');
              }
            }

            // Tô màu nền xanh nhạt (#e6f4ea) và viền xanh lá (#16a34a) cho cột ngày hôm nay giống hệt hình mẫu
            let tdClass = 'p-1 border border-slate-200 align-middle transition';
            let tdStyle = '';
            if (isToday) {
              tdStyle = `background-color: #e6f4ea; border-left: 2px solid #16a34a; border-right: 2px solid #16a34a; border-top: ${isFirstOfSession ? '2px solid #16a34a' : '1px solid #86efac'}; border-bottom: ${isLastOfSession ? '2px solid #16a34a' : '1px solid #86efac'};`;
            }

            cellsHtml += `
              <td class="${tdClass}" style="${tdStyle}">
                <div class="tkb-cell-editable" 
                     style="${cellStyle}" 
                     contenteditable="${canEditTKB}" 
                     data-row="${cfg.id}" 
                     data-col="${d}" 
                     onfocus="onTKBCellFocus(this)"
                     onblur="onTKBCellBlur(this)">${formattedDisplay}</div>
              </td>
            `;
          }

          tbody.innerHTML += `
            <tr class="hover:bg-slate-50/60">
              <td class="p-2 border border-slate-200 font-bold bg-slate-50 text-slate-800 text-center sticky left-0 z-0 whitespace-nowrap">${cfg.label}</td>
              ${cellsHtml}
            </tr>
          `;
        }
      });
    };

    window.onTKBCellFocus = function(element) {
      const rowId = element.getAttribute('data-row');
      const colIdx = parseInt(element.getAttribute('data-col'));
      let row = (appData.tkbData.grid || []).find(r => r.id === rowId);
      if (row && row.cols[colIdx]) {
        element.innerText = row.cols[colIdx];
      }
    };

    window.onTKBCellBlur = function(element) {
      if (element.getAttribute('contenteditable') !== 'true') return;
      const rowId = element.getAttribute('data-row');
      const colIdx = parseInt(element.getAttribute('data-col'));
      const textVal = element.innerText.trim();

      let row = appData.tkbData.grid.find(r => r.id === rowId);
      if (!row) {
        row = { id: rowId, cols: ['', '', '', '', '', '', ''] };
        appData.tkbData.grid.push(row);
      }
      if (String(row.cols[colIdx] || '') === textVal) { window.renderTKBTable(); return; }
      row.cols[colIdx] = textVal;
      window.renderTKBTable();
      window.saveAllScheduleAndNotes(true);
    };

    window.renderNotes = function() {
      const renderList = (containerId, type) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        const list = (appData.tkbData.notes && appData.tkbData.notes[type]) ? appData.tkbData.notes[type] : [];
        const r = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
        const canEditNotes = (r === 'admin' || r === 'lopphohoctap' || r.includes('học tập') || r.includes('hoc tap'));

        container.innerHTML = list.map((item, idx) => `
          <div class="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
            <input type="checkbox" ${item.done ? 'checked' : ''} onchange="toggleNoteCheck('${type}', ${idx}, this.checked)" class="w-4 h-4 rounded text-blue-600">
            <input type="text" value="${item.text}" ${canEditNotes ? `onchange="updateNoteText('${type}', ${idx}, this.value)"` : 'readonly'} class="flex-1 text-xs outline-none ${item.done ? 'line-through text-slate-400' : 'text-slate-700 font-medium'} bg-transparent">
            ${canEditNotes ? `<button onclick="deleteNoteRow('${type}', ${idx})" class="text-slate-300 hover:text-red-500 text-xs"><i class="fa-solid fa-xmark"></i></button>` : ''}
          </div>
        `).join('');
      };

      renderList('noteTruongList', 'truong');
      renderList('noteNhaList', 'nha');
    };

    window.addNoteRow = function(type) {
      if (!appData.tkbData.notes) appData.tkbData.notes = { truong: [], nha: [] };
      if (!appData.tkbData.notes[type]) appData.tkbData.notes[type] = [];
      appData.tkbData.notes[type].push({ text: 'Nhiệm vụ mới...', done: false });
      window.renderNotes();
      window.saveAllScheduleAndNotes(true);
    };

    window.updateNoteText = function(type, idx, val) {
      appData.tkbData.notes[type][idx].text = val;
      window.saveAllScheduleAndNotes(true);
    };
    window.toggleNoteCheck = function(type, idx, done) {
      appData.tkbData.notes[type][idx].done = done;
      window.renderNotes();
      window.saveAllScheduleAndNotes(true);
    };
    window.deleteNoteRow = function(type, idx) {
      appData.tkbData.notes[type].splice(idx, 1);
      window.renderNotes();
      window.saveAllScheduleAndNotes(true);
    };

    window.saveAllScheduleAndNotes = function(silent = false) {
      const btn = document.getElementById('btnSaveSchedule');
      if (btn && !silent) {
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';
        btn.disabled = true;
      }

      window.google.script.run.withFailureHandler(err => {
        if (btn && !silent) { btn.innerHTML = 'Lưu Thay Đổi'; btn.disabled = false; }
        alert('Không thể lưu TKB: ' + (err?.message || String(err)));
      }).withSuccessHandler(res => {
        if (!res || !res.success) {
          if (btn && !silent) { btn.innerHTML = 'Lưu Thay Đổi'; btn.disabled = false; }
          alert('Lưu TKB thất bại: ' + (res?.message || 'Không rõ nguyên nhân'));
          return;
        }
        if (btn && !silent) {
          btn.innerHTML = '<i class="fa-solid fa-check"></i> Đã lưu';
          btn.classList.replace('bg-emerald-600', 'bg-blue-600');
          setTimeout(() => {
            btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu Thay Đổi';
            btn.classList.replace('bg-blue-600', 'bg-emerald-600');
            btn.disabled = false;
          }, 1500);
        }
      }).saveTKBPackage(appData.tkbData.grid, appData.tkbData.notes, getAuthToken(), appData.tkbData.effectiveDate || '');
    };

window.exportTKBAndNotesImages = async function() {
      const btn = document.getElementById('btnExportTKBImg');
      const oldHtml = btn ? btn.innerHTML : '';
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xuất 2 trang ảnh...';
        btn.disabled = true;
      }

      try {
        // Tự động nạp thư viện html2canvas để chụp DOM ra ảnh PNG chất lượng cao
        if (!window.html2canvas) {
          await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
          });
        }

        const slogan = (appData.appConfig && appData.appConfig.headerSlogan) ? appData.appConfig.headerSlogan : '10A14 - Đoàn Kết - Học Tốt';
        const brandTitle = (appData.appConfig && appData.appConfig.brandTitle) ? appData.appConfig.brandTitle : 'MR Vy';
        const todayStr = document.getElementById('currentDateBadge') ? document.getElementById('currentDateBadge').innerText : '';

        // ================= TẠO TRANG 1: THỜI KHÓA BIỂU + CHÚ THÍCH BÊN DƯỚI =================
        const page1Wrap = document.createElement('div');
        page1Wrap.style.cssText = 'position:fixed; left:-9999px; top:0; width:1150px; background:#ffffff; padding:28px 32px; font-family:Arial,sans-serif; color:#1e293b; z-index:-1;';

        const tkbTableOrig = document.querySelector('#tblFullTKBBody')?.closest('table');
        const tkbTableClone = tkbTableOrig ? tkbTableOrig.cloneNode(true) : null;
        if (tkbTableClone) {
          tkbTableClone.style.width = '100%';
          tkbTableClone.querySelectorAll('.sticky').forEach(el => el.classList.remove('sticky'));
        }

        const legendItems = [
          { code: 'Chào cờ / SH', desc: 'Chào cờ đầu tuần / Sinh hoạt lớp' },
          { code: 'HĐTN-HN', desc: 'Hoạt động trải nghiệm, hướng nghiệp' },
          { code: 'GDKT&PL', desc: 'Giáo dục kinh tế và pháp luật' },
          { code: 'GDTC', desc: 'Giáo dục thể chất (Thể dục)' },
          { code: 'GDQP&AN', desc: 'Giáo dục quốc phòng và an ninh' },
          { code: 'GDĐP', desc: 'Nội dung giáo dục của địa phương' }
        ];

        page1Wrap.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #19376D; padding-bottom:12px; margin-bottom:16px;">
            <div>
              <div style="font-size:22px; font-weight:900; color:#19376D; text-transform:uppercase; letter-spacing:0.5px;">📅 THỜI KHÓA BIỂU TUẦN — ${slogan}</div>
              <div style="font-size:12px; color:#64748b; font-weight:bold; margin-top:4px;">Hệ thống quản lý lớp ${brandTitle} • Cập nhật: ${todayStr}</div>
            </div>
            <div style="background:#059669; color:#ffffff; font-weight:800; font-size:12px; padding:6px 14px; border-radius:10px;">TRANG 1 / 2: THỜI KHÓA BIỂU</div>
          </div>
          <div id="exportTableSlot"></div>
          <div style="margin-top:18px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:14px; padding:14px 18px;">
            <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:8px;">
              📌 Chú thích viết tắt & Ký hiệu trên Thời Khóa Biểu:
            </div>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px 16px; font-size:12px; color:#334155;">
              ${legendItems.map(item => `<div><b style="color:#19376D;">• ${item.code}:</b> ${item.desc}</div>`).join('')}
            </div>
            <div style="margin-top:10px; padding-top:8px; border-top:1px dashed #cbd5e1; display:flex; gap:24px; font-size:11px; color:#475569; font-weight:bold;">
              <span>🟥 <b style="color:#dc2626;">Chữ đỏ nghiêng (Dòng 2 trong ô):</b> Ghi chú dặn dò / Kiểm tra / Học bù</span>
              <span>🟩 <b style="color:#16a34a;">Cột tô nền xanh lá:</b> Ngày học hiện tại trong tuần</span>
            </div>
          </div>
        `;
        document.body.appendChild(page1Wrap);
        if (tkbTableClone) page1Wrap.querySelector('#exportTableSlot').appendChild(tkbTableClone);

        // ================= TẠO TRANG 2: GHI CHÚ VÀ CÔNG VIỆC ĐỘC LẬP =================
        const page2Wrap = document.createElement('div');
        page2Wrap.style.cssText = 'position:fixed; left:-9999px; top:0; width:1150px; background:#ffffff; padding:28px 32px; font-family:Arial,sans-serif; color:#1e293b; z-index:-1;';

        const truongNotes = (appData.tkbData?.notes?.truong) || [];
        const nhaNotes = (appData.tkbData?.notes?.nha) || [];

        const buildNotesHtml = (list, emptyText, accentColor, bgBox) => {
          if (!list || list.length === 0) {
            return `<div style="padding:18px; text-align:center; color:#94a3b8; font-style:italic; font-size:13px;">${emptyText}</div>`;
          }
          return list.map((item, idx) => `
            <div style="display:flex; align-items:center; gap:10px; background:#ffffff; padding:10px 14px; border-radius:10px; border:1px solid ${accentColor}; margin-bottom:8px;">
              <span style="display:inline-flex; width:22px; height:22px; border-radius:6px; align-items:center; justify-content:center; font-size:12px; font-weight:bold; background:${item.done ? '#10b981' : bgBox}; color:${item.done ? '#ffffff' : '#334155'};">
                ${item.done ? '✓' : (idx + 1)}
              </span>
              <span style="font-size:13px; font-weight:600; color:${item.done ? '#94a3b8' : '#1e293b'}; text-decoration:${item.done ? 'line-through' : 'none'};">
                ${item.text || ''}
              </span>
            </div>
          `).join('');
        };

        page2Wrap.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #19376D; padding-bottom:12px; margin-bottom:20px;">
            <div>
              <div style="font-size:22px; font-weight:900; color:#19376D; text-transform:uppercase; letter-spacing:0.5px;">📝 BẢNG GHI CHÚ & CÔNG VIỆC TRONG TUẦN — ${slogan}</div>
              <div style="font-size:12px; color:#64748b; font-weight:bold; margin-top:4px;">Hệ thống quản lý lớp ${brandTitle} • Ngày xuất: ${todayStr}</div>
            </div>
            <div style="background:#7c3aed; color:#ffffff; font-weight:800; font-size:12px; padding:6px 14px; border-radius:10px;">TRANG 2 / 2: GHI CHÚ & CÔNG VIỆC</div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px;">
            <div style="background:#eff6ff; border:2px solid #bfdbfe; border-radius:16px; padding:16px;">
              <div style="font-size:15px; font-weight:800; color:#1e3a8a; text-transform:uppercase; border-bottom:2px solid #bfdbfe; padding-bottom:8px; margin-bottom:12px;">
                🏫 CÔNG VIỆC & GHI CHÚ Ở TRƯỜNG (${truongNotes.length})
              </div>
              ${buildNotesHtml(truongNotes, 'Chưa có ghi chú công việc ở trường.', '#bfdbfe', '#dbeafe')}
            </div>

            <div style="background:#faf5ff; border:2px solid #e9d5ff; border-radius:16px; padding:16px;">
              <div style="font-size:15px; font-weight:800; color:#581c87; text-transform:uppercase; border-bottom:2px solid #e9d5ff; padding-bottom:8px; margin-bottom:12px;">
                🏠 CÔNG VIỆC & GHI CHÚ Ở NHÀ (${nhaNotes.length})
              </div>
              ${buildNotesHtml(nhaNotes, 'Chưa có ghi chú công việc ở nhà.', '#e9d5ff', '#f3e8ff')}
            </div>
          </div>
        `;
        document.body.appendChild(page2Wrap);

        // Chụp Trang 1 và Trang 2 thành 2 file ảnh PNG độ phân giải 2x
        const canvas1 = await window.html2canvas(page1Wrap, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
        const canvas2 = await window.html2canvas(page2Wrap, { scale: 2, backgroundColor: '#ffffff', useCORS: true });

        document.body.removeChild(page1Wrap);
        document.body.removeChild(page2Wrap);

        const dateTag = new Date().toISOString().slice(0, 10).split('-').reverse().join('-');

        // Tải xuống Trang 1: Thời Khóa Biểu + Chú thích
        const link1 = document.createElement('a');
        link1.download = `Trang1_ThoiKhoaBieu_${dateTag}.png`;
        link1.href = canvas1.toDataURL('image/png');
        document.body.appendChild(link1);
        link1.click();
        document.body.removeChild(link1);

        // Tải xuống Trang 2: Ghi chú và Công việc độc lập (cách 400ms để trình duyệt cho phép tải 2 file liên tiếp)
        await new Promise(r => setTimeout(r, 400));
        const link2 = document.createElement('a');
        link2.download = `Trang2_GhiChuCongViec_${dateTag}.png`;
        link2.href = canvas2.toDataURL('image/png');
        document.body.appendChild(link2);
        link2.click();
        document.body.removeChild(link2);

      } catch (err) {
        alert('Lỗi xuất ảnh: ' + err.message);
      } finally {
        if (btn) {
          btn.innerHTML = oldHtml;
          btn.disabled = false;
        }
      }
    };
    
    
  function removeVN(str) {
      return String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function normalizeSubjectFromText(rawText) {
      if (!rawText) return '';
      const s = removeVN(rawText);
      const compact = s.replace(/\s+/g, '');
      if (!compact || compact.length < 2) return '';

      // 1. Ưu tiên kiểm tra GDĐP, GDKT&PL, GDQP&AN, GDTC trước để không bị trùng từ "giáo dục" / "nội dung"
      if (
        s.includes('dia phuong') || s.includes('noi dung') || s.includes('cua dia') ||
        compact.includes('gddp') || compact.includes('diaphuong') || compact.includes('noidung') || compact.includes('phuong')
      ) return 'GDĐP';

      if (s.includes('kinh te') || s.includes('phap luat') || compact.includes('gdkt') || compact.includes('kinhte') || compact.includes('phapluat')) return 'GDKT&PL';
      if (s.includes('quoc phong') || s.includes('an ninh') || compact.includes('gdqp') || compact.includes('quocphong') || compact.includes('anninh')) return 'GDQP&AN';
      if (s.includes('the chat') || s.includes('the duc') || compact.includes('gdtc') || compact.includes('thechat')) return 'GDTC';

      // 2. Hoạt động trải nghiệm, hướng nghiệp
      if (
        s.includes('trai nghiem') || s.includes('huong nghiep') || s.includes('hoat dong') ||
        compact.includes('hdtn') || compact.includes('trainghiem') || compact.includes('huongnghiep') || compact.includes('nghiem')
      ) return 'HĐTN-HN';

      // 3. Các môn học cơ bản (Bắt cả lỗi OCR đọc nhầm "Địa lí" -> "Đàa lí", "Đla lí", "Đja lí")
      if (compact.includes('chaoco') || compact.includes('cha0c0') || s.includes('chao co') || compact.includes('chao')) return 'Chào cờ';
      if (s.includes('sinh hoat') || compact.includes('sinhhoat') || compact.includes('shl')) return 'Sinh hoạt';
      if (s.includes('ngoai ngu') || s.includes('tieng anh') || compact.includes('ngoaingu') || compact.includes('ngoai')) return 'Tiếng Anh';
      if (s.includes('toan') || compact.includes('toan') || compact.includes('t0an')) return 'Toán';
      if (s.includes('ngu van') || /\bvan\b/.test(s) || compact.includes('nguvan')) return 'Ngữ văn';
      if (s.includes('vat li') || s.includes('vat ly') || compact.includes('vatli') || compact.includes('vatly') || compact.includes('vatl') || /\bvat\b/.test(s)) return 'Vật lí';
      if (s.includes('hoa hoc') || /\bhoa\b/.test(s) || compact.includes('hoahoc')) return 'Hóa học';
      if (s.includes('sinh hoc') || compact.includes('sinhhoc')) return 'Sinh học';
      if (s.includes('lich su') || compact.includes('lichsu') || compact.includes('lich')) return 'Lịch sử';
      if (
        s.includes('dia li') || s.includes('dia ly') || s.includes('daa li') ||
        compact.includes('diali') || compact.includes('dialy') || compact.includes('daali') ||
        compact.includes('d1ali') || compact.includes('dlali') || compact.includes('djali') ||
        compact.includes('iali') || compact.includes('aali') || /^d[a-z]{1,3}li/.test(compact) || /\bdia\b/.test(s)
      ) return 'Địa lí';
      if (s.includes('cong nghe') || compact.includes('congnghe') || compact.includes('cong')) return 'Công nghệ';
      if (s.includes('tin hoc') || /\btin\b/.test(s) || compact.includes('tinhoc')) return 'Tin học';

      return rawText.trim().split('\n')[0].substring(0, 18);
    }

    // CÁCH 1: DÁN TRỰC TIẾP TỪ EXCEL / WORD (0.5 GIÂY - CHÍNH XÁC 100%)
    window.openPasteTKBModal = function() {
      const raw = prompt('📋 Copy vùng bảng Thời Khóa Biểu từ Excel/Word rồi dán (Ctrl+V) vào ô dưới đây:');
      if (!raw || !raw.trim()) return;

      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const targetIds = ['S1', 'S2', 'S3', 'S4', 'S5', 'C1', 'C2', 'C3', 'C4'];
      const validRows = [];

      for (const line of lines) {
        const low = removeVN(line);
        if (low.includes('buoi sang') || low.includes('buoi chieu') || (low.includes('thu 2') && low.includes('thu 3'))) continue;
        let cells = line.split('\t');
        // Nếu cột đầu là số thứ tự tiết (1..5) thì bỏ cột đầu đi
        if (cells.length >= 2 && /^[1-5]$/.test(cells[0].trim())) {
          cells = cells.slice(1);
        }
        const mapped = [0, 1, 2, 3, 4, 5].map(i => normalizeSubjectFromText(cells[i] || ''));
        mapped.push('');
        if (mapped.some(Boolean) || cells.length >= 5) {
          validRows.push(mapped);
        }
      }

      const newGrid = targetIds.map((id, idx) => ({
        id,
        cols: validRows[idx] || ['', '', '', '', '', '', '']
      }));

      appData.tkbData.grid = newGrid;
      window.renderTKBTable();
      alert('🎉 Đã điền Thời Khóa Biểu tức thì! Hãy kiểm tra và bấm "Lưu Thay Đổi".');
    };

    // Local timetable OCR
    const tkbAIIds = ['S1', 'S2', 'S3', 'S4', 'S5', 'C1', 'C2', 'C3', 'C4'];
    const tkbAIDays = ['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];
    let tkbAIDraft = null;

    function validateTKBAIClient(grid) {
      if (!Array.isArray(grid) || grid.length !== 9) throw new Error('Kết quả OCR không đủ 9 hàng.');
      const ids = grid.map(r => r && r.id);
      if (new Set(ids).size !== 9 || tkbAIIds.some(id => !ids.includes(id))) throw new Error('Mã tiết trả về bị sai hoặc bị trùng.');
      return tkbAIIds.map(id => {
        const row = grid.find(r => r.id === id);
        if (!Array.isArray(row.cols) || row.cols.length !== 7 || row.cols.some(s => typeof s !== 'string')) {
          throw new Error('Dữ liệu ở hàng ' + id + ' không đủ 7 ô.');
        }
        return { id, cols: [...row.cols.slice(0, 6), ''] };
      });
    }

    let tkbPreviewURL = '', tkbScanFile = null, tkbResult = null, tkbSelected = null;
    let tkbFlags = new Set(), tkbBusy = false, tkbScanVersion = 0, tkbOriginalMode = false;
    let tkbManualMode = false, tkbRegions = [], tkbCorner = null;
    const te = id => document.getElementById(id);
    const tkbCanEdit = () => { const r=String(currentUser?.role||'').toLowerCase(); return r==='admin'||r==='lopphohoctap'||r.includes('học tập')||r.includes('hoc tap'); };
    const tkbSetStatus = (text,percent=0) => { te('tkbReviewStatus').textContent=text;te('tkbScanProgress').value=percent; };
    function tkbControls(){te('tkbApplyButton').disabled=tkbBusy||!tkbAIDraft||tkbManualMode;te('tkbRescanButton').disabled=tkbBusy||!tkbScanFile;te('tkbManualButton').disabled=tkbBusy||!tkbScanFile;te('tkbNextFlag').disabled=!tkbFlags.size||tkbBusy||tkbManualMode;te('tkbVerifyCell').disabled=!tkbSelected||tkbBusy||tkbManualMode;te('tkbQuickSubject').disabled=!tkbSelected||tkbBusy||tkbManualMode;}
    function tkbFlagCount(){te('tkbReviewCount').textContent=tkbResult?(tkbResult.scannedCount+' ô có chữ • '+tkbFlags.size+' ô cần kiểm tra'):'Chưa có kết quả';tkbControls();}
    window.tkbReviewZoom=function(value){te('tkbSourceWrap').style.width=Number(value)+'%';};
    function tkbOverlay(box,color='#2563eb'){const el=document.createElement('div');el.className='tkb-overlay-box';el.style.left=(box.x1*100)+'%';el.style.top=(box.y1*100)+'%';el.style.width=((box.x2-box.x1)*100)+'%';el.style.height=((box.y2-box.y1)*100)+'%';el.style.borderColor=color;te('tkbSourceOverlay').appendChild(el);}
    function tkbDrawOverlay(){te('tkbSourceOverlay').replaceChildren();if(tkbManualMode){tkbRegions.forEach((b,i)=>tkbOverlay(b,i?'#d97706':'#059669'));if(tkbCorner)tkbOverlay({x1:tkbCorner.x-.004,y1:tkbCorner.y-.004,x2:tkbCorner.x+.004,y2:tkbCorner.y+.004});return;}if(tkbOriginalMode||!tkbSelected||!tkbResult)return;const b=tkbResult.cellDetails?.[tkbSelected]?.box;if(b)tkbOverlay({x1:b.x1/tkbResult.width,x2:b.x2/tkbResult.width,y1:b.y1/tkbResult.height,y2:b.y2/tkbResult.height});}
    function tkbRenderCrop(){const c=te('tkbSelectedCrop'),b=tkbResult?.cellDetails?.[tkbSelected]?.box,img=te('tkbAIOriginalImage');c.classList.add('hidden');if(!b||tkbOriginalMode||!img.complete||!img.naturalWidth)return;const w=b.x2-b.x1,h=b.y2-b.y1;if(w<=0||h<=0)return;c.width=Math.min(500,Math.round(w*2));c.height=Math.max(1,Math.round(c.width*h/w));c.getContext('2d').drawImage(img,b.x1,b.y1,w,h,0,0,c.width,c.height);c.classList.remove('hidden');}
    function tkbSelectCell(key){tkbSelected=key;te('tkbAIReviewTable').querySelectorAll('textarea').forEach(e=>e.classList.toggle('tkb-selected',e.dataset.key===key));const detail=tkbResult?.cellDetails?.[key];te('tkbCellInfo').classList.remove('hidden');const [r,i]=key.split('-');te('tkbCellLabel').textContent=(r[0]==='S'?'Sáng':'Chiều')+' '+r.slice(1)+' • '+tkbAIDays[Number(i)];te('tkbCellRaw').textContent=detail&&detail.confidence!==null?'OCR: '+(detail.raw||'chưa đọc được')+' ('+Math.round(detail.confidence)+'%)'+(detail.alternative?' • Đọc lại: '+detail.alternative:''):'Ô trống hoặc không có trong ảnh';if(tkbOriginalMode&&tkbResult?.preview){tkbOriginalMode=false;te('tkbAIOriginalImage').src=tkbResult.preview;te('tkbToggleSource').textContent='Ảnh gốc';}tkbDrawOverlay();tkbRenderCrop();tkbControls();}
    window.tkbToggleSource=function(){if(!tkbResult||tkbManualMode)return;tkbOriginalMode=!tkbOriginalMode;te('tkbAIOriginalImage').src=tkbOriginalMode?tkbPreviewURL:tkbResult.preview;te('tkbToggleSource').textContent=tkbOriginalMode?'Ảnh đã cân':'Ảnh gốc';tkbDrawOverlay();tkbRenderCrop();};
    window.tkbVerifyCell=function(){if(!tkbSelected||tkbBusy)return;tkbFlags.delete(tkbSelected);const el=te('tkbAIReviewTable').querySelector('textarea[data-key="'+tkbSelected+'"]');if(el)el.classList.remove('tkb-flag');tkbFlagCount();};
    window.tkbSetSubject=function(select){if(!tkbSelected||!tkbAIDraft||!select.value)return;const [r,i]=tkbSelected.split('-'),value=select.value==='__blank'?'':select.value;const row=tkbAIDraft.find(x=>x.id===r);if(row)row.cols[Number(i)]=value;const el=te('tkbAIReviewTable').querySelector('textarea[data-key="'+tkbSelected+'"]');if(el)el.value=value;select.value='';window.tkbVerifyCell();};
    window.tkbNextFlag=function(){const arr=[...tkbFlags];if(!arr.length)return;const key=arr[(arr.indexOf(tkbSelected)+1)%arr.length];const el=te('tkbAIReviewTable').querySelector('textarea[data-key="'+key+'"]');if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});tkbSelectCell(key);}};
    window.closeTKBAIReview=function(){if(tkbBusy){if(!confirm('Dừng xem kết quả? Quá trình OCR sẽ dừng sau bước đang chạy.'))return;}tkbScanVersion++;tkbBusy=false;te('tkbAIReviewModal').classList.add('hidden');te('tkbAIOriginalImage').removeAttribute('src');if(tkbPreviewURL)URL.revokeObjectURL(tkbPreviewURL);tkbPreviewURL='';tkbScanFile=null;tkbAIDraft=null;tkbResult=null;tkbSelected=null;tkbFlags.clear();tkbManualMode=false;tkbRegions=[];tkbCorner=null;};
    function showTKBAIReview(result){tkbResult=result;tkbAIDraft=validateTKBAIClient(result.grid);tkbFlags=new Set((result.uncertainCells||[]).filter(key=>/^[SC][1-5]-[0-5]$/.test(key)));tkbSelected=null;tkbManualMode=false;tkbOriginalMode=false;te('tkbManualTools').classList.add('hidden');te('tkbSourceWrap').classList.remove('tkb-picking');te('tkbToggleSource').classList.remove('hidden');te('tkbToggleSource').textContent='Ảnh gốc';te('tkbPreviewEffectiveDate').value=result.effectiveDate;te('tkbPreviewDateSource').textContent=result.dateSource==='image'?'Đọc từ ảnh':'Mặc định thứ Hai tuần tới';te('tkbAIOriginalImage').src=result.preview||tkbPreviewURL;te('tkbAIOriginalImage').onload=tkbRenderCrop;te('tkbCellInfo').classList.add('hidden');tkbDrawOverlay();
      const table=te('tkbAIReviewTable');table.replaceChildren();const head=document.createElement('thead'),h=document.createElement('tr');['Tiết',...tkbAIDays].forEach((v,i)=>{const th=document.createElement('th');th.textContent=v;h.appendChild(th);});head.appendChild(h);table.appendChild(head);const body=document.createElement('tbody');
      tkbAIDraft.forEach((row,ri)=>{if(ri===0||ri===5){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=7;td.className='tkb-session-label';td.textContent=ri===0?'BUỔI SÁNG':'BUỔI CHIỀU';tr.appendChild(td);body.appendChild(tr);}const tr=document.createElement('tr'),label=document.createElement('td');label.className='tkb-row-label';label.textContent='T'+row.id.slice(1);tr.appendChild(label);row.cols.slice(0,6).forEach((value,ci)=>{const td=document.createElement('td'),input=document.createElement('textarea'),key=row.id+'-'+ci;input.rows=2;input.maxLength=150;input.value=value;input.dataset.key=key;input.setAttribute('aria-label',row.id+' '+tkbAIDays[ci]);if(tkbFlags.has(key))input.classList.add('tkb-flag');input.onfocus=()=>tkbSelectCell(key);input.oninput=()=>{tkbAIDraft[ri].cols[ci]=input.value;};td.appendChild(input);tr.appendChild(td);});body.appendChild(tr);});table.appendChild(body);const messages=result.warnings||[];te('tkbAIWarnings').textContent=messages.join(' • ');te('tkbAIWarnings').classList.toggle('hidden',!messages.length);tkbFlagCount();}
    window.tkbBeginManual=function(){if(tkbBusy||!tkbScanFile)return;tkbManualMode=true;tkbRegions=[];tkbCorner=null;tkbOriginalMode=true;te('tkbAIOriginalImage').src=tkbPreviewURL;te('tkbSourceWrap').classList.add('tkb-picking');te('tkbManualTools').classList.remove('hidden');te('tkbToggleSource').classList.add('hidden');te('tkbCellInfo').classList.add('hidden');te('tkbManualHint').textContent='Buổi sáng: chạm góc trên trái ô môn đầu tiên (không lấy tiêu đề và cột tiết), rồi góc dưới phải của cả 5 tiết.';te('tkbRunManual').disabled=true;tkbDrawOverlay();tkbControls();};
    window.tkbPickPoint=function(event){if(!tkbManualMode||tkbRegions.length>=2)return;const rect=te('tkbAIOriginalImage').getBoundingClientRect();if(!rect.width||!rect.height)return;const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));if(!tkbCorner){tkbCorner={x,y};te('tkbManualHint').textContent='Chạm góc dưới phải vùng môn học '+(tkbRegions.length?'buổi chiều.':'buổi sáng.');}else{const box={x1:Math.min(x,tkbCorner.x),x2:Math.max(x,tkbCorner.x),y1:Math.min(y,tkbCorner.y),y2:Math.max(y,tkbCorner.y)};tkbCorner=null;if(box.x2-box.x1<.15||box.y2-box.y1<.08){te('tkbManualHint').textContent='Vùng quá nhỏ, chọn lại hai góc.';tkbDrawOverlay();return;}tkbRegions.push(box);te('tkbManualHint').textContent=tkbRegions.length===1?'Buổi chiều: chọn hai góc bao quanh 4 tiết, chỉ lấy cột ngày.':'Đã chọn hai vùng. Chọn số cột ngày rồi bấm Quét vùng chọn.';te('tkbRunManual').disabled=tkbRegions.length!==2;}tkbDrawOverlay();};
    window.tkbRunManual=function(){if(tkbRegions.length!==2||tkbBusy)return;runTKBScan({manual:{regions:tkbRegions.map(x=>({...x})),days:Number(te('tkbManualDays').value)}});};
    window.tkbRescan=function(){if(!tkbBusy&&tkbScanFile)runTKBScan();};
    async function runTKBScan(options={}){if(tkbBusy||!tkbScanFile||!tkbCanEdit())return;const version=++tkbScanVersion;tkbBusy=true;tkbAIDraft=null;tkbResult=null;tkbSelected=null;tkbFlags.clear();tkbManualMode=false;te('tkbManualTools').classList.add('hidden');te('tkbSourceWrap').classList.remove('tkb-picking');te('tkbAIReviewTable').replaceChildren();te('tkbAIWarnings').classList.add('hidden');te('tkbToggleSource').classList.add('hidden');te('tkbCellInfo').classList.add('hidden');te('tkbReviewCount').textContent='Đang nhận diện...';te('tkbSourceOverlay').replaceChildren();tkbControls();tkbSetStatus('Đang chuẩn bị ảnh...',0);try{const result=await scanTKBLocally(tkbScanFile,(msg,pct)=>{if(version===tkbScanVersion)tkbSetStatus(msg,pct);},{...options,isCancelled:()=>version!==tkbScanVersion});if(version!==tkbScanVersion)return;showTKBAIReview(result);tkbSetStatus('Hoàn tất • kiểm tra ô màu vàng trước khi áp dụng.',100);}catch(e){if(version!==tkbScanVersion)return;tkbSetStatus('Chưa đọc được bảng. TKB đang sử dụng không thay đổi.',0);te('tkbAIWarnings').textContent=e?.message||String(e);te('tkbAIWarnings').classList.remove('hidden');}finally{if(version===tkbScanVersion){tkbBusy=false;tkbControls();}}}
    window.applyTKBAIReview=function(){if(!tkbAIDraft||tkbBusy||tkbManualMode||!tkbCanEdit())return;try{const checked=validateTKBAIClient(tkbAIDraft),dateInput=te('tkbPreviewEffectiveDate'),date=dateInput.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!dateInput.validity.valid)throw new Error('Chọn ngày hiệu lực hợp lệ.');if(!confirm((tkbFlags.size?'Còn '+tkbFlags.size+' ô cần kiểm tra. ':'')+'Áp dụng bản nháp TKB? Chưa lưu cho đến khi bấm Lưu TKB.'))return;appData.tkbData.grid=checked.map(row=>({id:row.id,cols:row.cols.map(x=>x.trim().slice(0,150))}));appData.tkbData.effectiveDate=date;window.renderTKBTable();window.closeTKBAIReview();alert('Đã áp dụng bản nháp. Bấm Lưu TKB để lưu.');}catch(e){alert(e?.message||String(e));}};
    window.handleScanTKBImage=function(input){const file=input.files?.[0];input.value='';if(!file||tkbBusy||!tkbCanEdit())return;if(tkbPreviewURL)URL.revokeObjectURL(tkbPreviewURL);tkbScanFile=file;tkbPreviewURL=URL.createObjectURL(file);te('tkbAIOriginalImage').src=tkbPreviewURL;te('tkbZoom').value='100';window.tkbReviewZoom(100);te('tkbAIReviewModal').classList.remove('hidden');runTKBScan();};
    // ================= CÔNG VIỆC =================
    window.renderStudentsForModal = function() {
      const container = document.getElementById('studentCheckList');
      if (!container) return;
      container.innerHTML = appData.students.map(s => `
        <label class="flex items-center gap-2 p-1.5 bg-white rounded-lg cursor-pointer border border-slate-200">
          <input type="checkbox" class="student-checkbox w-3.5 h-3.5 rounded text-blue-600" value="${s.maHS}" data-name="${s.hoTen}">
          <span class="truncate text-[11px] font-medium">${s.hoTen}</span>
        </label>
      `).join('');
    };

    window.toggleSelectAllStudents = function() {
      isAllSelected = !isAllSelected;
      document.querySelectorAll('.student-checkbox').forEach(cb => cb.checked = isAllSelected);
    };

    
    window.toggleProofCodeInput = function() {
      const checked = document.getElementById('taskRequireProof').checked;
      document.getElementById('proofCodeContainer').classList.toggle('hidden', !checked);
    };

    window.openTaskModal = function() {
      editingTaskId = null;
      document.getElementById('taskTitle').value = '';
      document.getElementById('taskDesc').value = '';
      document.getElementById('taskLink').value = '';
      document.getElementById('taskDeadline').value = '';
      document.getElementById('taskFile').value = '';
      document.getElementById('taskRequireProof').checked = false;
      document.getElementById('taskProofCode').value = '';
      window.toggleProofCodeInput();

      const btn = document.getElementById('btnSubmitTask');
      if (btn) {
        btn.innerText = 'Giao việc';
        btn.onclick = window.submitNewTask;
      }
      document.getElementById('taskModal').classList.remove('hidden');
    };
    window.closeTaskModal = function() { document.getElementById('taskModal').classList.add('hidden'); };

    window.submitNewTask = function() {
      const tieuDe = document.getElementById('taskTitle').value.trim();
      const noiDung = document.getElementById('taskDesc').value.trim();
      const link = document.getElementById('taskLink').value.trim();
      const hanChot = document.getElementById('taskDeadline').value;
      const fileInput = document.getElementById('taskFile');
      const requireProof = document.getElementById('taskRequireProof').checked;
      const proofCode = document.getElementById('taskProofCode').value.trim();
      
      const assignees = [];
      document.querySelectorAll('.student-checkbox:checked').forEach(cb => {
        assignees.push({ maHS: cb.value, hoTen: cb.getAttribute('data-name'), done: false, proofUrl: '' });
      });

      if (!tieuDe) { alert('Vui lòng nhập tên công việc!'); return; }
      if (requireProof && !proofCode) { alert('Vui lòng đặt tên Mã minh chứng (VD: BTVN01)!'); return; }
      if (assignees.length === 0) { alert('Vui lòng chọn ít nhất 1 học sinh nhận việc!'); return; }

      const formObj = {
        tieuDe: tieuDe, noiDung: noiDung, link: link,
        hanChot: hanChot ? hanChot.split('-').reverse().join('/') : 'Không thời hạn',
        nguoiGiao: currentUser.hoTen,
        requireProof: requireProof,
        proofCode: proofCode,
        assignees: assignees
      };

      const btn = document.getElementById('btnSubmitTask');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const reader = new FileReader();
        reader.onload = function(e) {
          const fileData = { fileName: file.name, mimeType: file.type, base64: e.target.result };
          sendTaskToServer(formObj, fileData);
        };
        reader.readAsDataURL(file);
      } else {
        sendTaskToServer(formObj, null);
      }
    };

    function sendTaskToServer(formObj, fileData) {
      window.google.script.run.withSuccessHandler(res => {
        document.getElementById('btnSubmitTask').innerText = 'Giao việc';
        document.getElementById('btnSubmitTask').disabled = false;
        if (res.success) {
          if (res.emailSentCount > 0) {
            alert(`Đã giao việc và gửi email thông báo thành công cho ${res.emailSentCount} học sinh!`);
          }
          window.closeTaskModal();
          window.loadData();
        } else {
          alert('Lỗi: ' + res.message);
        }
      }).createTaskWithFile(formObj, fileData, getAuthToken());
    }

    function extractMonthFromDateStr(dateStr) {
      if (!dateStr || String(dateStr).toLowerCase().includes('không')) return '';
      const clean = String(dateStr).trim();
      if (clean.includes('/')) {
        const parts = clean.split('/');
        if (parts.length >= 2) return String(parseInt(parts[1], 10));
      }
      if (clean.includes('-')) {
        const parts = clean.split('-');
        if (parts.length >= 2) return String(parseInt(parts[1], 10));
      }
      return '';
    }

    function parseDateDDMMYYYY(dateStr) {
      if (!dateStr || String(dateStr).toLowerCase().includes('không')) return null;
      const parts = String(dateStr).trim().split('/');
      if (parts.length === 3) {
        return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])).getTime();
      }
      return null;
    }

    function getTaskCreatedTime(task) {
      if (task.id && task.id.startsWith('CV_')) {
        const ts = parseInt(task.id.replace('CV_', ''), 10);
        if (!isNaN(ts)) return ts;
      }
      return 0;
    }

    function taskDueVN(value) {
      const s=String(value||'').trim();
      const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s|$)/);
      const day=m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):(/^\d{4}-\d{2}-\d{2}(?:T|\s|$)/.test(s)?s.slice(0,10):'');
      if(!day)return null;
      const check=new Date(day+'T00:00:00Z');
      if(!Number.isFinite(check.getTime())||check.toISOString().slice(0,10)!==day)return null;
      return Date.parse(day+'T00:00:00+07:00')+86400000;
    }
    function isTaskExpired(dateStr) { const due=taskDueVN(dateStr); return due!==null && Date.now()>=due; }
    function taskTimingLabel(a,due,now=Date.now()) {
      if(due===null)return 'Không thời hạn';
      if(!a.done)return now>=due?'Quá hạn chưa xong':'Còn hạn';
      const t=typeof a.completedAt==='string'&&/^\d{4}-\d{2}-\d{2}T.*Z$/.test(a.completedAt)?Date.parse(a.completedAt):NaN;
      if(!Number.isFinite(t)||t>now)return 'Đã xong (không rõ thời điểm)';
      return t<due?'Đúng hạn':'Nộp trễ';
    }
    function taskTimingDetails(task) {
      const due=taskDueVN(task.hanChot);if(due===null)return '';
      const groups=new Map();const now=Date.now();
      task.assignees.forEach(a=>{const label=taskTimingLabel(a,due,now);if(!groups.has(label))groups.set(label,[]);groups.get(label).push(a.hoTen||a.maHS);});
      return '<details class="border rounded-lg px-2 py-1.5 mb-2 text-xs"><summary class="cursor-pointer font-bold">Chi tiết đúng hạn / quá hạn</summary>'+['Đúng hạn','Nộp trễ','Quá hạn chưa xong','Còn hạn','Đã xong (không rõ thời điểm)'].filter(k=>groups.has(k)).map(k=>'<div class="mt-1"><b>'+k+' ('+groups.get(k).length+'):</b> '+groups.get(k).map(hrEscape).join(', ')+'</div>').join('')+'</details>';
    }

    window.renderTasks = function() {
      const container = document.getElementById('taskList');
      if (!container) return;
      const filterMonth = document.getElementById('filterMonth').value;
      const filterStatus = document.getElementById('filterStatus').value;
      const sortTaskBy = document.getElementById('sortTaskBy') ? document.getElementById('sortTaskBy').value : 'deadline_asc';
      
      container.innerHTML = '';
      let hasMyPendingTask = false;
      const r = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
      const isAdmin = (r === 'admin');
      const isLopTruong = (r === 'loptruong' || r.includes('lớp trưởng') || r.includes('lop truong'));
      const isBiThu = (r === 'bithu' || r.includes('bí thư') || r.includes('bi thu'));
      const isManager = (isAdmin || isLopTruong || isBiThu);

      let filteredTasks = appData.tasks.filter(t => {
        let month = extractMonthFromDateStr(t.hanChot) || extractMonthFromDateStr(t.ngayTao);
        if (filterMonth !== 'all' && month !== String(filterMonth)) return false;

        const myAss = t.assignees.find(a => String(a.maHS).toLowerCase() === String(currentUser.username).toLowerCase());
        const isAss = !!myAss;
        const isDone = myAss ? myAss.done : false;
        const isClassDone = t.assignees.length > 0 && t.assignees.every(a => a.done);

        if (filterStatus === 'my_pending' && (!isAss || isDone)) return false;
        if (filterStatus === 'my_done' && (!isAss || !isDone)) return false;
        if (filterStatus === 'class_pending' && isClassDone) return false;
        if (filterStatus === 'class_done' && !isClassDone) return false;
        return true;
      });

      filteredTasks.sort((a, b) => {
        const timeCreatedA = getTaskCreatedTime(a);
        const timeCreatedB = getTaskCreatedTime(b);
        if (sortTaskBy === 'created_desc') return timeCreatedB - timeCreatedA;
        if (sortTaskBy === 'created_asc') return timeCreatedA - timeCreatedB;
        if (sortTaskBy === 'deadline_asc') {
          const dlA = parseDateDDMMYYYY(a.hanChot);
          const dlB = parseDateDDMMYYYY(b.hanChot);
          if (dlA !== null && dlB !== null) {
            if (dlA !== dlB) return dlA - dlB;
            return timeCreatedB - timeCreatedA;
          }
          if (dlA !== null && dlB === null) return -1;
          if (dlA === null && dlB !== null) return 1;
          return timeCreatedB - timeCreatedA;
        }
        return 0;
      });

      if (filteredTasks.length === 0) {
        container.innerHTML = `<div class="bg-white p-6 rounded-2xl text-center text-slate-400 text-xs font-medium border">Không có công việc nào phù hợp với bộ lọc!</div>`;
      } else {
        filteredTasks.forEach(t => {
          const myAss = t.assignees.find(a => String(a.maHS).toLowerCase() === String(currentUser.username).toLowerCase());
          const isAssignedToMe = !!myAss;
          const isMyTaskDone = myAss ? myAss.done : false;
          const myProofUrl = myAss ? (myAss.proofUrl || '') : '';
          const isExpired = isTaskExpired(t.hanChot);

          if (isAssignedToMe && !isMyTaskDone && !isExpired) {
            hasMyPendingTask = true;
          }

          const total = t.assignees.length;
          const completed = t.assignees.filter(a => a.done).length;
          const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
          const uncompletedList = t.assignees.filter(a => !a.done);
          const submittedProofs = t.assignees.filter(a => a.done && a.proofUrl);
          const isClassAllDone = (total > 0 && completed === total);

          let cardStyle = 'border-slate-200 bg-white shadow-sm';
          let statusBadge = '';

          if (isManager) {
            if (isClassAllDone) {
              cardStyle = 'border-2 border-emerald-500 bg-emerald-50/15 shadow-sm';
              statusBadge = `<span class="bg-emerald-600 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1 shadow-sm"><i class="fa-solid fa-circle-check"></i> Đã xong 100%</span>`;
            } else if (isExpired) {
              cardStyle = 'border-2 border-slate-700 bg-slate-100/70 shadow-sm';
              statusBadge = `<span class="bg-slate-800 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1 shadow-sm"><i class="fa-solid fa-clock-rotate-left"></i> Đã hết hạn (${uncompletedList.length})</span>`;
            } else {
              cardStyle = 'border-2 border-red-500 bg-red-50/15 shadow-sm';
              statusBadge = `<span class="bg-red-600 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1 shadow-sm"><i class="fa-solid fa-clock"></i> Chưa xong (${uncompletedList.length})</span>`;
            }
          } else {
            if (isAssignedToMe) {
              if (isMyTaskDone) {
                cardStyle = 'border-2 border-emerald-400 bg-emerald-50/20 shadow-sm';
                statusBadge = `<span class="bg-emerald-600 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1"><i class="fa-solid fa-check"></i> Đã xong</span>`;
              } else if (isExpired) {
                cardStyle = 'border-2 border-slate-800 bg-slate-900/5 shadow-sm';
                statusBadge = `<span class="bg-slate-800 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1"><i class="fa-solid fa-ban"></i> Đã quá hạn</span>`;
              } else {
                cardStyle = 'urgent-blink';
                statusBadge = `<span class="bg-red-600 text-white font-extrabold px-3 py-1 rounded-full text-xs animate-pulse tracking-wide flex items-center gap-1 shadow-sm"><i class="fa-solid fa-triangle-exclamation"></i> GẤP GẤP!!</span>`;
              }
            } else {
              statusBadge = `<span class="bg-slate-100 text-slate-600 font-bold px-3 py-1 rounded-full text-xs">Việc chung</span>`;
            }
          }

          container.innerHTML += `
            <div class="rounded-3xl p-5 border ${cardStyle} transition flex flex-col justify-between">
              <div>
                <div class="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h3 class="font-extrabold ${isExpired && !isClassAllDone ? 'text-slate-900' : 'text-slate-800'} text-base leading-snug">${t.tieuDe}</h3>
                    ${t.requireProof ? `<span class="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-bold text-[11px]"><i class="fa-solid fa-camera"></i> Bắt buộc nộp minh chứng (Mã: ${t.proofCode})</span>` : ''}
                  </div>
                  <div class="flex items-center gap-2 flex-shrink-0">
                    ${statusBadge}
                    ${isManager ? `
                      <button onclick="openEditTaskModal('${t.id}')" class="text-blue-600 hover:text-blue-800 text-sm p-1" title="Sửa / Gia hạn hạn chót">
                        <i class="fa-solid fa-pen-to-square"></i>
                      </button>
                    ` : ''}
                    ${isAdmin ? `
                      <button onclick="deleteTaskAction('${t.id}')" class="text-slate-300 hover:text-red-500 text-sm p-1" title="Xóa nhiệm vụ (Chỉ GV)">
                        <i class="fa-solid fa-trash"></i>
                      </button>
                    ` : ''}
                  </div>
                </div>

                <p class="text-sm text-slate-700 mb-3 whitespace-pre-line">${t.noiDung || 'Không có mô tả chi tiết.'}</p>

                <div class="flex flex-wrap gap-2 mb-3">
                  ${t.link ? `<a href="${t.link}" target="_blank" class="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold hover:bg-blue-100 transition"><i class="fa-solid fa-link"></i> Mở link</a>` : ''}
                  ${t.file ? `<a href="${t.file}" target="_blank" class="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold hover:bg-emerald-100 transition"><i class="fa-solid fa-file-arrow-down"></i> Tải File</a>` : ''}
                  ${myProofUrl ? `<a href="${myProofUrl}" target="_blank" class="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-50 text-purple-700 rounded-xl text-xs font-bold hover:bg-purple-100 transition"><i class="fa-solid fa-file-circle-check"></i> Minh chứng của tôi</a>` : ''}
                </div>

                <div class="mb-3 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                  <div class="flex justify-between items-center font-bold text-slate-600 mb-1">
                    <span>Tiến độ: <b class="${isClassAllDone ? 'text-emerald-600' : 'text-blue-600'}">${completed}/${total}</b> (${percent}%)</span>
                    <span class="${isExpired && !isClassAllDone ? 'text-red-600 font-bold' : 'text-slate-500'}">Hạn: ${t.hanChot} ${isExpired && !isClassAllDone ? '(Đã hết hạn)' : ''}</span>
                  </div>
                  <div class="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div class="${isClassAllDone ? 'bg-emerald-500' : (isExpired ? 'bg-slate-700' : 'bg-blue-600')} h-2 rounded-full transition-all" style="width: ${percent}%"></div>
                  </div>
                </div>

                ${isManager ? taskTimingDetails(t) : ''}
                ${isManager && submittedProofs.length > 0 ? `
                  <div class="text-xs bg-purple-50/70 p-2.5 rounded-xl border border-purple-200 mb-2">
                    <b class="font-bold text-purple-900 block mb-1"><i class="fa-solid fa-folder-open mr-1"></i> Minh chứng đã nộp (${submittedProofs.length}):</b>
                    <div class="flex flex-wrap gap-1.5">
                      ${submittedProofs.map(sp => `<a href="${sp.proofUrl}" target="_blank" class="px-2 py-0.5 bg-white border border-purple-200 rounded-lg text-[11px] text-purple-700 font-semibold hover:bg-purple-100">${t.proofCode} - ${sp.maHS} (${sp.hoTen})</a>`).join('')}
                    </div>
                  </div>
                ` : ''}

                ${uncompletedList.length > 0 ? `
                  <div class="text-xs text-amber-900 bg-amber-50/90 p-2.5 rounded-xl border border-amber-200 mb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <b class="font-bold">Chưa hoàn thành (${uncompletedList.length}):</b> <span>${uncompletedList.map(u => u.hoTen).join(', ')}</span>
                    </div>
                    ${isAdmin ? `
                      <button onclick="penalizeUnfinishedTask('${t.id}')" class="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-[11px] flex-shrink-0 shadow transition flex items-center gap-1">
                        <i class="fa-solid fa-gavel"></i> Phạt vi phạm
                      </button>
                    ` : ''}
                  </div>
                ` : `
                  <div class="text-xs text-emerald-800 bg-emerald-50 p-2 rounded-xl text-center font-bold border border-emerald-200 mb-2">
                    <i class="fa-solid fa-circle-check text-emerald-600 mr-1"></i> Tất cả đã hoàn thành 100%!
                  </div>
                `}
              </div>

              <div class="pt-3 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-2">
                <span class="text-xs text-slate-400">Giao bởi: <b>${t.nguoiGiao}</b> | ${t.ngayTao || ''}</span>
                ${isAssignedToMe ? (
                  isMyTaskDone ? `
                    <button onclick="toggleDone('${t.id}', false)" class="px-4 py-2 rounded-xl font-bold text-xs bg-emerald-100 text-emerald-800 transition flex items-center justify-center gap-1.5">
                      <i class="fa-solid fa-check"></i> Đã hoàn thành (Hủy)
                    </button>
                  ` : (
                    isExpired ? `
                      <button disabled class="px-4 py-2 rounded-xl font-bold text-xs bg-slate-200 text-slate-500 cursor-not-allowed flex items-center justify-center gap-1.5">
                        <i class="fa-solid fa-lock"></i> Đã khóa (Quá hạn)
                      </button>
                    ` : (
                      t.requireProof ? `
                        <button onclick="openProofUploadModal('${t.id}')" class="px-4 py-2 rounded-xl font-bold text-xs bg-amber-600 hover:bg-amber-700 text-white shadow-md transition flex items-center justify-center gap-1.5">
                          <i class="fa-solid fa-camera"></i> Nộp minh chứng & Hoàn thành
                        </button>
                      ` : `
                        <button onclick="toggleDone('${t.id}', true)" class="px-4 py-2 rounded-xl font-bold text-xs bg-red-600 text-white shadow-md shadow-red-500/30 transition flex items-center justify-center gap-1.5">
                          <i class="fa-solid fa-check-double"></i> Xác nhận xong
                        </button>
                      `
                    )
                  )
                ) : `<span class="text-xs text-slate-400 italic">Không phân công cho bạn</span>`}
              </div>
            </div>
          `;
        });
      }

      const badge = document.getElementById('sidebarBadge');
      if (badge) badge.classList.toggle('hidden', !hasMyPendingTask);
      const bnavBadgeWork = document.getElementById('bnavBadgeWork');
      if (bnavBadgeWork) bnavBadgeWork.classList.toggle('hidden', !hasMyPendingTask);
    };

    window.openProofUploadModal = function(taskId) {
      const t = appData.tasks.find(x => x.id === taskId);
      if (!t) return;
      document.getElementById('proofModalTaskId').value = t.id;
      document.getElementById('proofModalTaskTitle').innerText = t.tieuDe;
      document.getElementById('proofModalAutoName').innerText = `${t.proofCode || 'MC'} - ${currentUser.username}`;
      document.getElementById('studentProofFile').value = '';
      document.getElementById('proofUploadModal').classList.remove('hidden');
    };

    window.closeProofUploadModal = function() {
      document.getElementById('proofUploadModal').classList.add('hidden');
    };

    window.submitStudentProof = function() {
      const taskId = document.getElementById('proofModalTaskId').value;
      const fileInput = document.getElementById('studentProofFile');
      if (!fileInput.files || fileInput.files.length === 0) {
        alert('Vui lòng chọn ảnh hoặc file minh chứng trước khi xác nhận!');
        return;
      }

      const file = fileInput.files[0];
      const btn = document.getElementById('btnSubmitProof');
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tải minh chứng...';
      btn.disabled = true;

      const reader = new FileReader();
      reader.onload = function(e) {
        const proofFileData = {
          fileName: file.name,
          mimeType: file.type,
          base64: e.target.result
        };
        window.google.script.run.withSuccessHandler(res => {
          btn.innerHTML = '<i class="fa-solid fa-check-double"></i> Tải lên & Hoàn thành';
          btn.disabled = false;
          if (res.success) {
            window.closeProofUploadModal();
            window.loadData();
          } else {
            alert('Lỗi: ' + res.message);
          }
        }).toggleTaskStatus(taskId, currentUser.username, true, getAuthToken(), proofFileData);
      };
      reader.readAsDataURL(file);
    };

    window.openEditTaskModal = function(taskId) {
      const t = appData.tasks.find(x => x.id === taskId);
      if (!t) return;
      editingTaskId = taskId;

      document.getElementById('taskTitle').value = t.tieuDe;
      document.getElementById('taskDesc').value = t.noiDung || '';
      document.getElementById('taskLink').value = t.link || '';
      document.getElementById('taskRequireProof').checked = !!t.requireProof;
      document.getElementById('taskProofCode').value = t.proofCode || '';
      window.toggleProofCodeInput();
      
      if (t.hanChot && t.hanChot.includes('/')) {
        const p = t.hanChot.split('/');
        if (p.length === 3) document.getElementById('taskDeadline').value = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
      } else {
        document.getElementById('taskDeadline').value = '';
      }

      const assignedIds = t.assignees.map(a => String(a.maHS).toLowerCase());
      document.querySelectorAll('.student-checkbox').forEach(cb => {
        cb.checked = assignedIds.includes(String(cb.value).toLowerCase());
      });

      const btn = document.getElementById('btnSubmitTask');
      btn.innerText = 'Lưu / Gia hạn';
      btn.onclick = window.submitEditTask;

      document.getElementById('taskModal').classList.remove('hidden');
    };

    window.submitEditTask = function() {
      if (!editingTaskId) return;
      const tieuDe = document.getElementById('taskTitle').value.trim();
      const noiDung = document.getElementById('taskDesc').value.trim();
      const link = document.getElementById('taskLink').value.trim();
      const hanChot = document.getElementById('taskDeadline').value;
      const requireProof = document.getElementById('taskRequireProof').checked;
      const proofCode = document.getElementById('taskProofCode').value.trim();

      if (!tieuDe) { alert('Vui lòng nhập tên công việc!'); return; }
      if (requireProof && !proofCode) { alert('Vui lòng đặt tên Mã minh chứng!'); return; }

      const currentTask = appData.tasks.find(x => x.id === editingTaskId);
      const existingMap = {};
      if (currentTask) {
        currentTask.assignees.forEach(a => {
          existingMap[a.maHS] = { done: a.done, proofUrl: a.proofUrl || '' };
        });
      }

      const assignees = [];
      document.querySelectorAll('.student-checkbox:checked').forEach(cb => {
        const oldState = existingMap[cb.value] || { done: false, proofUrl: '' };
        assignees.push({
          maHS: cb.value,
          hoTen: cb.getAttribute('data-name'),
          done: oldState.done,
          proofUrl: oldState.proofUrl
        });
      });

      if (assignees.length === 0) { alert('Vui lòng chọn ít nhất 1 học sinh!'); return; }

      const taskObj = {
        id: editingTaskId,
        tieuDe: tieuDe,
        noiDung: noiDung,
        link: link,
        hanChot: hanChot ? hanChot.split('-').reverse().join('/') : 'Không thời hạn',
        requireProof: requireProof,
        proofCode: proofCode,
        assignees: assignees
      };

      const btn = document.getElementById('btnSubmitTask');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Giao việc';
        btn.disabled = false;
        btn.onclick = window.submitNewTask;
        editingTaskId = null;
        if (res.success) {
          window.closeTaskModal();
          window.loadData();
        } else alert('Lỗi: ' + res.message);
      }).updateTaskDetails(taskObj, getAuthToken());
    };

    window.penalizeUnfinishedTask = function(taskId) {
      if (confirm('Xác nhận phạt vi phạm lỗi "Không hoàn thành NV" (-1 điểm) vào điểm nề nếp tháng hiện tại đối với các bạn chưa xong việc?')) {
        window.google.script.run.withSuccessHandler(res => {
          if (res.success) {
            alert(`Đã ghi nhận phạt trừ -1 điểm cho ${res.count} học sinh vào bảng điểm Tháng ${res.month}!`);
            window.loadData();
          } else {
            alert('Lỗi: ' + res.message);
          }
        }).penalizeUnfinishedTaskStudents(taskId, getAuthToken());
      }
    };

    window.toggleDone = function(taskId, isChecked) {
      window.google.script.run.withSuccessHandler(res => {
        if (res.success) window.loadData();
        else alert('Lỗi: ' + res.message);
      }).toggleTaskStatus(taskId, currentUser.username, isChecked, getAuthToken());
    };

    window.deleteTaskAction = function(taskId) {
      if (confirm('Bạn có chắc chắn muốn xóa công việc này?')) {
        window.google.script.run.withSuccessHandler(res => { if (res.success) window.loadData(); }).deleteTask(taskId, getAuthToken());
      }
    };
    
    // ================= ĐIỂM CỘNG / TRỪ =================
    window.switchBonusSubView = function(view) {
      currentBonusSubView = view;
      if (view === 'summary') {
        document.getElementById('bonusSummaryView').classList.remove('hidden');
        document.getElementById('bonusHistoryView').classList.add('hidden');
        document.getElementById('btnSubBonusSummary').className = "px-4 py-2 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800 transition";
        document.getElementById('btnSubBonusHistory').className = "px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition";
      } else {
        document.getElementById('bonusSummaryView').classList.add('hidden');
        document.getElementById('bonusHistoryView').classList.remove('hidden');
        document.getElementById('btnSubBonusSummary').className = "px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition";
        document.getElementById('btnSubBonusHistory').className = "px-4 py-2 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800 transition";
      }
      window.renderBonusView();
    };

    window.renderBonusView = function() {
      const filterSubEl = document.getElementById('filterBonusSubject');
      if (!filterSubEl) return;
      const filterSub = filterSubEl.value;
      const r = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
      const canManageBonus = (r === 'admin' || r === 'lopphohoctap' || r.includes('học tập') || r.includes('hoc tap'));

      const studentMap = {};
      appData.students.forEach(s => {
        studentMap[String(s.maHS).toLowerCase()] = { maHS: s.maHS, hoTen: s.hoTen, plusTotal: 0, minusTotal: 0 };
      });

      appData.bonusPoints.forEach(b => {
        if (filterSub !== 'all' && b.monHoc !== filterSub) return;
        const key = String(b.maHS).trim().toLowerCase();
        if (studentMap[key]) {
          const score = parseFloat(b.diem) || 0;
          if (score >= 0) studentMap[key].plusTotal += score;
          else studentMap[key].minusTotal += Math.abs(score);
        }
      });

      const summaryBody = document.getElementById('bonusSummaryTableBody');
      summaryBody.innerHTML = Object.values(studentMap).map((st, idx) => {
        const netScore = Math.round((st.plusTotal - st.minusTotal) * 100) / 100;
        return `
          <tr class="hover:bg-slate-50 transition">
            <td class="p-3 text-center font-bold text-slate-400">${idx + 1}</td>
            <td class="p-3 font-mono font-bold text-blue-700">${st.maHS}</td>
            <td class="p-3 font-bold text-slate-800">${st.hoTen}</td>
            <td class="p-3 text-center"><span class="bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full text-xs">+${st.plusTotal.toFixed(2)}</span></td>
            <td class="p-3 text-center"><span class="bg-red-50 text-red-600 font-bold px-2.5 py-1 rounded-full text-xs">-${st.minusTotal.toFixed(2)}</span></td>
            <td class="p-3 text-center font-extrabold text-sm ${netScore >= 0 ? 'text-emerald-700' : 'text-red-600'}">
              ${netScore >= 0 ? '+' : ''}${netScore.toFixed(2)} đ
            </td>
            <td class="p-3 text-center">
              <button onclick="viewStudentBonusHistory('${st.maHS}')" class="text-xs text-blue-600 font-bold hover:underline">
                <i class="fa-solid fa-eye mr-1"></i> Chi tiết
              </button>
            </td>
          </tr>
        `;
      }).join('');

      const historyBody = document.getElementById('bonusHistoryTableBody');
      const thAction = document.getElementById('thBonusAction');
      if (thAction) thAction.classList.toggle('hidden', !canManageBonus);

      let filteredBonus = appData.bonusPoints.filter(b => filterSub === 'all' || b.monHoc === filterSub);

      if (filteredBonus.length === 0) {
        historyBody.innerHTML = `<tr><td colspan="9" class="p-6 text-center text-slate-400">Chưa có lịch sử ghi điểm nào!</td></tr>`;
        return;
      }

      historyBody.innerHTML = filteredBonus.map((b, idx) => {
        const score = parseFloat(b.diem) || 0;
        return `
          <tr class="hover:bg-slate-50 transition">
            <td class="p-3 text-center font-bold text-slate-400">${idx + 1}</td>
            <td class="p-3 font-bold text-slate-800">${b.hoTen} <span class="text-[10px] text-slate-400 block">${b.maHS}</span></td>
            <td class="p-3 font-bold text-blue-600">${b.monHoc}</td>
            <td class="p-3 text-center">
              <span class="px-2.5 py-1 rounded-full font-extrabold text-xs ${score >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}">
                ${score >= 0 ? '+' : ''}${score}
              </span>
            </td>
            <td class="p-3 text-center text-slate-500 font-mono text-[11px]">${b.quyUoc || '---'}</td>
            <td class="p-3 text-slate-700">${b.lyDo}</td>
            <td class="p-3 text-slate-400 text-[11px]">${b.ngay}</td>
            <td class="p-3 text-slate-500 text-[11px] font-medium">${b.nguoiNhap}</td>
            ${canManageBonus ? `
              <td class="p-3 text-center">
                <div class="flex items-center justify-center gap-2">
                  <button onclick="openEditBonusModal('${b.id}')" class="text-blue-500 hover:text-blue-700 p-1" title="Sửa"><i class="fa-solid fa-pen"></i></button>
                  <button onclick="deleteBonusItem('${b.id}')" class="text-red-400 hover:text-red-600 p-1" title="Xóa"><i class="fa-solid fa-trash"></i></button>
                </div>
              </td>
            ` : ''}
          </tr>
        `;
      }).join('');
    };

    window.viewStudentBonusHistory = function(maHS) {
      window.switchBonusSubView('history');
      const rows = document.querySelectorAll('#bonusHistoryTableBody tr');
      rows.forEach(r => {
        r.style.display = r.innerText.includes(maHS) ? '' : 'none';
      });
    };

    window.calculateBonusTotalScore = function() {
      const type = document.getElementById('bnType').value;
      const countVal = document.getElementById('bnCount').value.replace(',', '.');
      const rateVal = document.getElementById('bnRate').value.replace(',', '.');
      const count = parseFloat(countVal) || 1;
      const rate = parseFloat(rateVal) || 0.25;
      let total = Math.round(count * rate * 100) / 100;
      if (type === 'minus') total = -total;

      const preview = document.getElementById('bnFinalScorePreview');
      if (preview) {
        preview.innerText = (total > 0 ? '+' : '') + total + ' điểm';
        preview.className = total >= 0 ? 'text-emerald-700 font-extrabold text-sm' : 'text-red-600 font-extrabold text-sm';
      }
      return total;
    };

    window.openBonusBatchModal = function() {
      document.getElementById('bnReason').value = '';
      document.getElementById('bnCount').value = '1';
      document.getElementById('bnRate').value = '0.25';
      const scope=bonusGroupScope();
      document.getElementById('bnRate').readOnly=!!scope;
      document.getElementById('btnSelectAllBonus').textContent=scope?'Chọn cả tổ':'Chọn cả lớp';
      isAllBonusSelected=false;
      window.calculateBonusTotalScore();

      const container = document.getElementById('bonusStudentCheckList');
      container.innerHTML = appData.students.filter(s=>!scope||Number(s.toSo)===scope).map(s => `
        <label class="flex items-center gap-2 p-1.5 bg-white rounded-lg cursor-pointer border border-slate-200 hover:bg-emerald-50/40">
          <input type="checkbox" class="bonus-student-checkbox w-3.5 h-3.5 rounded text-emerald-600" value="${s.maHS}" data-name="${s.hoTen}">
          <span class="truncate font-medium">${s.hoTen}</span>
        </label>
      `).join('');

      document.getElementById('bonusBatchModal').classList.remove('hidden');
    };

    window.closeBonusBatchModal = function() {
      document.getElementById('bonusBatchModal').classList.add('hidden');
    };

    window.toggleSelectAllBonusStudents = function() {
      isAllBonusSelected = !isAllBonusSelected;
      document.querySelectorAll('.bonus-student-checkbox').forEach(cb => cb.checked = isAllBonusSelected);
    };

    window.submitBatchBonus = function() {
      const monHoc = document.getElementById('bnSubject').value;
      let lyDo = document.getElementById('bnReason').value.trim();
      const count = document.getElementById('bnCount').value;
      const rate = document.getElementById('bnRate').value;
      const finalScore = window.calculateBonusTotalScore();

      const selectedStudents = [];
      document.querySelectorAll('.bonus-student-checkbox:checked').forEach(cb => {
        selectedStudents.push({ maHS: cb.value, hoTen: cb.getAttribute('data-name') });
      });

      if (selectedStudents.length === 0) { alert('Vui lòng chọn ít nhất 1 học sinh nhận điểm!'); return; }
      if (!lyDo) {
        lyDo = finalScore >= 0 ? 'Phát biểu / Đóng góp xây dựng bài' : 'Nhắc nhở / Chưa hoàn thành bài';
      }

      const quyUocText = `${count} ${finalScore >= 0 ? 'cộng' : 'trừ'} (${count}x${rate}=${finalScore})`;

      const batchObj = {
        monHoc: monHoc,
        type: document.getElementById('bnType').value,
        diem: finalScore,
        soCong: count,
        quyUoc: quyUocText,
        lyDo: lyDo,
        nguoiNhap: currentUser.hoTen + ' (' + currentUser.role + ')',
        students: selectedStudents
      };

      const btn = document.getElementById('btnSubmitBonusBatch');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Lưu Tất Cả';
        btn.disabled = false;
        if (res.success) {
          window.closeBonusBatchModal();
          window.loadData();
        } else alert('Lỗi: ' + res.message);
      }).addBatchBonusPoints(batchObj, getAuthToken());
    };

    window.openEditBonusModal = function(id) {
      const b = appData.bonusPoints.find(x => x.id === id);
      if (!b) return;
      document.getElementById('edBonusId').value = b.id;
      document.getElementById('edBonusStudentName').value = b.hoTen + ' (' + b.maHS + ')';
      document.getElementById('edBonusSubject').value = b.monHoc;
      document.getElementById('edBonusScore').value = b.diem;
      document.getElementById('edBonusReason').value = b.lyDo;
      document.getElementById('editBonusModal').classList.remove('hidden');
    };

    window.closeEditBonusModal = function() {
      document.getElementById('editBonusModal').classList.add('hidden');
    };

    window.submitUpdateBonus = function() {
      const item = {
        id: document.getElementById('edBonusId').value,
        monHoc: document.getElementById('edBonusSubject').value,
        diem: parseFloat(document.getElementById('edBonusScore').value) || 0,
        lyDo: document.getElementById('edBonusReason').value.trim()
      };

      const btn = document.getElementById('btnSubmitUpdateBonus');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Cập nhật';
        btn.disabled = false;
        if (res.success) {
          window.closeEditBonusModal();
          window.loadData();
        } else alert('Lỗi: ' + res.message);
      }).updateBonusPoint(item, getAuthToken());
    };

    window.deleteBonusItem = function(id) {
      if (confirm('Bạn có chắc chắn muốn xóa dòng điểm này?')) {
        window.google.script.run.withSuccessHandler(res => {
          if (res.success) window.loadData();
          else alert('Lỗi: ' + res.message);
        }).deleteBonusPoint(id, getAuthToken());
      }
    };

    

    // ================= VI PHẠM & NỀ NẾP =================
    window.switchViolationSubView = function(view) {
      currentVpSubView = view;
      if (view === 'summary') {
        document.getElementById('vpSummaryView').classList.remove('hidden');
        document.getElementById('vpHistoryView').classList.add('hidden');
        document.getElementById('btnSubVpSummary').className = "flex-1 py-1.5 rounded-lg text-xs font-bold bg-amber-200/80 text-amber-900 transition shadow-sm";
        document.getElementById('btnSubVpHistory').className = "flex-1 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition";
      } else {
        document.getElementById('vpSummaryView').classList.add('hidden');
        document.getElementById('vpHistoryView').classList.remove('hidden');
        document.getElementById('btnSubVpSummary').className = "flex-1 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition";
        document.getElementById('btnSubVpHistory').className = "flex-1 py-1.5 rounded-lg text-xs font-bold bg-amber-200/80 text-amber-900 transition shadow-sm";
      }
      window.renderViolationsView();
    };

    window.onVpTypeChange = function() {
      const doubleInput = document.getElementById('vpDoubleSaoDo');
      doubleInput.checked = false;
      document.getElementById('vpDoubleSaoDoWrap').classList.add('hidden');
      document.getElementById('vpDoubleSaoDoWrap').classList.remove('flex');
      const typeEl = document.getElementById('vpType');
      const select = document.getElementById('vpPresetCategory');
      if (!typeEl || !select) return;

      const type = typeEl.value;
      const list = (VP_PRESETS[type] || []).filter(p => !groupScope() || !p.name.startsWith('Khác'));
      select.innerHTML = list.map(p => `
        <option value="${hrEscape(p.name)}" data-score="${p.score}">${hrEscape(p.name)} (${p.name.startsWith('Khác...') ? 'Tùy chọn' : (p.score > 0 ? '+' : '') + p.score + 'đ'})</option>
      `).join('');

      window.onVpCategorySelect();
      document.getElementById('btnSubmitVpBatch').disabled = !list.length;
    };

    window.onVpCategorySelect = function() {
      const select = document.getElementById('vpPresetCategory');
      const scoreInput = document.getElementById('vpScoreInput');
      const reqSign = document.getElementById('vpNoteRequiredSign');
      if (!select || !scoreInput) return;

      const selectedOption = select.options[select.selectedIndex];
      if (!selectedOption) return;

      const defaultScore = parseFloat(selectedOption.getAttribute('data-score')) || 0;
      const checkbox = document.getElementById('vpDoubleSaoDo');
      checkbox.checked = false;
      const canDouble = String(currentUser?.role || '').toLowerCase() === 'admin' && document.getElementById('vpType').value === 'TRU' && !selectedOption.value.startsWith('Khác...');
      const doubleWrap = document.getElementById('vpDoubleSaoDoWrap');
      doubleWrap.classList.toggle('hidden', !canDouble);
      doubleWrap.classList.toggle('flex', canDouble);
      scoreInput.value = defaultScore;

      if (selectedOption.value.startsWith('Khác')) {
        scoreInput.readOnly = false;
        if (reqSign) reqSign.classList.remove('hidden');
      } else {
        scoreInput.readOnly = true;
        if (reqSign) reqSign.classList.add('hidden');
      }
      window.updateVpScoreBadge();
    };

    window.onVpDoubleSaoDoChange = function() {
      const select = document.getElementById('vpPresetCategory');
      const selected = select.options[select.selectedIndex];
      if (!selected) return;
      const score = Number(selected.getAttribute('data-score')) || 0;
      document.getElementById('vpScoreInput').value = score * (document.getElementById('vpDoubleSaoDo').checked ? 2 : 1);
      window.updateVpScoreBadge();
    };

    window.updateVpScoreBadge = function() {
      const scoreInput = document.getElementById('vpScoreInput');
      const badge = document.getElementById('vpScoreBadgePreview');
      if (!scoreInput || !badge) return;

      const score = parseFloat(scoreInput.value) || 0;
      badge.innerText = (score > 0 ? '+' : '') + score + ' điểm';
      badge.className = score >= 0 ? 'px-4 py-2 rounded-xl font-extrabold text-sm bg-emerald-100 text-emerald-800' : 'px-4 py-2 rounded-xl font-extrabold text-sm bg-red-100 text-red-700';
    };

    window.openViolationBatchModal = function() {
      const modal = document.getElementById('violationBatchModal');
      if (!modal) return;
      const detailInput = document.getElementById('vpDetailInput');
      if (detailInput) detailInput.value = '';
      const dateInput = document.getElementById('vpDateInput');
      const today = hrToday();
      const canBackdate = String(currentUser?.role || '').toLowerCase() === 'admin';
      dateInput.max = today;
      dateInput.value = today;
      dateInput.readOnly = !canBackdate;
      document.getElementById('vpDateHelp').textContent = canBackdate ? 'Chọn ngày thực tế để nhập bù; số liệu được tính vào đúng tuần và tháng.' : 'GVCN có quyền nhập bù ngày trước.';
      window.onVpTypeChange();

      const container = document.getElementById('vpStudentCheckList');
      const scope = groupScope();
      isAllVpSelected = false;
      document.getElementById('btnSelectAllVp').textContent = scope ? 'Chọn cả tổ' : 'Chọn cả lớp';
      if (container && appData && appData.students) {
        container.innerHTML = appData.students.filter(s => !scope || Number(s.toSo) === scope).map(s => `
          <label class="flex items-center gap-2 p-1.5 bg-white rounded-lg cursor-pointer border border-slate-200 hover:bg-amber-50/40">
            <input type="checkbox" class="vp-student-checkbox w-3.5 h-3.5 rounded text-amber-600" value="${s.maHS}" data-name="${s.hoTen}">
            <span class="truncate font-medium">${s.hoTen}</span>
          </label>
        `).join('');
      }
      modal.classList.remove('hidden');
    };

    window.closeViolationBatchModal = function() {
      document.getElementById('violationBatchModal').classList.add('hidden');
    };

    window.toggleSelectAllVpStudents = function() {
      isAllVpSelected = !isAllVpSelected;
      document.querySelectorAll('.vp-student-checkbox').forEach(cb => cb.checked = isAllVpSelected);
    };

    window.submitBatchViolations = function() {
      const type = document.getElementById('vpType').value;
      const category = document.getElementById('vpPresetCategory').value;
      const score = parseFloat(document.getElementById('vpScoreInput').value) || 0;
      const detail = document.getElementById('vpDetailInput').value.trim();
      const date = document.getElementById('vpDateInput').value;
      const today = hrToday();
      if (!date || vpDateISO(date) !== date || date > today) return alert('Vui lòng chọn ngày ghi nhận hợp lệ, không sau ngày hôm nay.');
      if (date !== today && String(currentUser?.role || '').toLowerCase() !== 'admin') return alert('Chỉ GVCN được nhập bù ngày trước.');

      if (!category) return alert('Chưa có danh mục ghi nhận phù hợp.');
      if (category.startsWith('Khác') && !detail) {
        alert('Khi chọn mục "Khác...", bạn bắt buộc phải ghi rõ lý do chi tiết!');
        return;
      }

      const selectedStudents = [];
      document.querySelectorAll('.vp-student-checkbox:checked').forEach(cb => {
        selectedStudents.push({ maHS: cb.value, hoTen: cb.getAttribute('data-name') });
      });

      if (selectedStudents.length === 0) { alert('Vui lòng chọn ít nhất 1 học sinh!'); return; }

      const doubleSaoDo = document.getElementById('vpDoubleSaoDo').checked;
      if (doubleSaoDo && !confirm('Xác nhận tất cả học sinh đã chọn là thành viên Đội Sao đỏ và thuộc trường hợp trừ điểm gấp đôi?')) return;

      const batchObj = {
        date, doubleSaoDo,
        loai: type,
        danhMuc: category,
        diem: score,
        chiTiet: detail || category,
        nguoiNhap: currentUser.hoTen + ' (' + currentUser.role + ')',
        students: selectedStudents
      };

      const btn = document.getElementById('btnSubmitVpBatch');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      const requestToken = getAuthToken();
      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Lưu Tất Cả';
        btn.disabled = false;
        if (requestToken !== getAuthToken()) return;
        if (res.success) {
          window.closeViolationBatchModal();
          if (date !== today) {
            refreshVpYears(date.slice(0,4));
            document.getElementById('filterVpYear').value = date.slice(0,4);
            document.getElementById('filterVpMonth').value = String(Number(date.slice(5,7)));
            document.getElementById('filterVpWeek').value = String(getWeekOfMonthFromDateStr(date));
            window.switchViolationSubView('history');
          }
          window.loadData();
          if (hrData && !hrDirty && !hrBusy) window.loadHomeroom(true);
        } else alert('Lỗi: ' + res.message);
      }).withFailureHandler(err => {
        btn.innerText = 'Lưu Tất Cả';
        btn.disabled = false;
        if (requestToken === getAuthToken()) alert(err?.message || 'Không lưu được ghi nhận.');
      }).addBatchViolations(batchObj, requestToken);
    };

    window.openVpConfigModal = function() {
      const modal = document.getElementById('vpConfigModal');
      if (!modal) return;

      const renderRows = (type, containerId) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        const list = (VP_PRESETS && VP_PRESETS[type]) ? VP_PRESETS[type] : [];
        container.innerHTML = list.filter(p => !p.name.startsWith('Khác')).map(p => `
          <div class="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
            <input type="text" value="${hrEscape(p.name)}" class="preset-name-${type} flex-1 min-w-0 p-1.5 border rounded-lg bg-slate-50 outline-none font-medium text-xs">
            <input type="number" value="${p.score}" class="preset-score-${type} w-20 p-1.5 border rounded-lg bg-slate-50 outline-none text-center font-bold text-xs">
            <button type="button" onclick="removePresetRow(this)" class="text-slate-400 hover:text-red-500 p-1"><i class="fa-solid fa-trash"></i></button>
          </div>
        `).join('');
      };

      renderRows('TRU', 'presetTruContainer');
      renderRows('CONG', 'presetCongContainer');
      modal.classList.remove('hidden');
    };

    window.closeVpConfigModal = function() {
      document.getElementById('vpConfigModal').classList.add('hidden');
    };

    window.addPresetRow = function(type) {
      const containerId = type === 'TRU' ? 'presetTruContainer' : 'presetCongContainer';
      const container = document.getElementById(containerId);
      if (!container) return;

      const div = document.createElement('div');
      div.className = "flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm";
      div.innerHTML = `
        <input type="text" placeholder="Tên mục mới" class="preset-name-${type} flex-1 min-w-0 p-1.5 border rounded-lg bg-slate-50 outline-none font-medium text-xs">
        <input type="number" value="${type === 'TRU' ? -2 : 2}" class="preset-score-${type} w-20 p-1.5 border rounded-lg bg-slate-50 outline-none text-center font-bold text-xs">
        <button type="button" onclick="removePresetRow(this)" class="text-slate-400 hover:text-red-500 p-1"><i class="fa-solid fa-trash"></i></button>
      `;
      container.appendChild(div);
    };

    window.removePresetRow = function(btn) {
      if (btn && btn.parentElement) btn.parentElement.remove();
    };

    window.saveVpPresetsConfigToServer = function() {
      const getList = (type) => {
        const list = [];
        const names = document.querySelectorAll(`.preset-name-${type}`);
        const scores = document.querySelectorAll(`.preset-score-${type}`);
        for (let i = 0; i < names.length; i++) {
          const val = names[i].value.trim();
          if (!val) continue;
          const raw = scores[i].value;
          const score = Number(raw);
          if (raw === '' || !Number.isFinite(score) || (type === 'TRU' ? score > 0 : score < 0)) throw new Error('Kiểm tra lại số điểm của mục: ' + val);
          list.push({ name: val, score });
        }
        list.push({ name: "Khác... (Tự nhập điểm & ghi chú)", score: 0 });
        return list;
      };

      let pending;
      try { pending = { TRU: getList('TRU'), CONG: getList('CONG') }; }
      catch (err) { return alert(err.message); }

      const btn = document.getElementById('btnSavePresetConfig');
      btn.innerText = 'Đang lưu...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Lưu Vào Hệ Thống';
        btn.disabled = false;
        if (res && res.success) {
          VP_PRESETS = res.presets;
          window.closeVpConfigModal();
          window.onVpTypeChange();
        } else alert('Lỗi: ' + (res ? res.message : 'Không xác định'));
      }).withFailureHandler(err => {
        btn.innerText = 'Lưu Vào Hệ Thống';
        btn.disabled = false;
        alert(err?.message || 'Không lưu được danh mục.');
      }).saveVpPresetsConfig(pending, getAuthToken());
    };

    function vpDateISO(value) {
      const s = String(value || '').trim();
      const match = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s|$)/);
      const iso = match ? match[3] + '-' + match[2].padStart(2,'0') + '-' + match[1].padStart(2,'0') : (/^\d{4}-\d{2}-\d{2}(?:T|\s|$)/.test(s) ? s.slice(0,10) : '');
      if (!iso) return '';
      const d = new Date(iso + 'T00:00:00Z');
      return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === iso ? iso : '';
    }

    function getWeekOfMonthFromDateStr(dateStr) {
      const iso = vpDateISO(dateStr);
      if (!iso) return null;
      const first = new Date(iso.slice(0,7) + '-01T00:00:00Z');
      return Math.ceil((Number(iso.slice(8,10)) + (first.getUTCDay() + 6) % 7) / 7);
    }

    function refreshVpYears(extraYear) {
      const el = document.getElementById('filterVpYear');
      if (!el) return;
      const selected = el.value || 'all';
      const years = new Set([hrToday().slice(0,4), ...appData.violations.map(v => vpDateISO(v.ngay).slice(0,4)).filter(Boolean)]);
      if (extraYear && /^\d{4}$/.test(extraYear)) years.add(extraYear);
      if (/^\d{4}$/.test(selected)) years.add(selected);
      el.innerHTML = '<option value="all">Tất cả các năm</option>' + Array.from(years).sort().reverse().map(y => '<option value="'+y+'">Năm '+y+'</option>').join('');
      el.value = selected;
    }

    function vpMatchesPeriod(v, year, month, week) {
      const iso = vpDateISO(v.ngay);
      if (year !== 'all' && (!iso || iso.slice(0,4) !== year)) return false;
      if (month !== 'all' && (!iso || String(Number(iso.slice(5,7))) !== month)) return false;
      if (week !== 'all' && String(getWeekOfMonthFromDateStr(v.ngay)) !== week) return false;
      return true;
    }

    window.renderViolationsView = function() {
      const filterMonthEl = document.getElementById('filterVpMonth');
      if (!filterMonthEl) return;
      refreshVpYears();
      const filterYear = document.getElementById('filterVpYear').value;
      const filterMonth = filterMonthEl.value;
      const filterWeek = document.getElementById('filterVpWeek').value;
      const r = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
      const canManage = (r === 'admin' || r === 'lopphokyluat' || r.includes('kỷ luật') || r.includes('trật tự'));

      const studentMap = {};
      appData.students.forEach(s => {
        studentMap[String(s.maHS).toLowerCase()] = { maHS: s.maHS, hoTen: s.hoTen, baseScore: 100, plusTotal: 0, minusTotal: 0 };
      });

      appData.violations.forEach(v => {
        if (!vpMatchesPeriod(v, filterYear, filterMonth, filterWeek)) return;

        const key = String(v.maHS).trim().toLowerCase();
        if (studentMap[key]) {
          const score = parseFloat(v.diem) || 0;
          if (score >= 0) studentMap[key].plusTotal += score;
          else studentMap[key].minusTotal += Math.abs(score);
        }
      });

      const summaryBody = document.getElementById('vpSummaryTableBody');
      summaryBody.innerHTML = Object.values(studentMap).map((st, idx) => {
        const currentScore = st.baseScore + st.plusTotal - st.minusTotal;
        return `
          <tr class="hover:bg-slate-50 transition">
            <td class="p-3 text-center font-bold text-slate-400">${idx + 1}</td>
            <td class="p-3 font-mono font-bold text-blue-700">${st.maHS}</td>
            <td class="p-3 font-bold text-slate-800">${st.hoTen}</td>
            <td class="p-3 text-center font-bold text-slate-500">100</td>
            <td class="p-3 text-center"><span class="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full text-xs">+${st.plusTotal}</span></td>
            <td class="p-3 text-center"><span class="bg-red-50 text-red-600 font-bold px-2 py-0.5 rounded-full text-xs">-${st.minusTotal}</span></td>
            <td class="p-3 text-center font-extrabold text-sm ${currentScore >= 90 ? 'text-emerald-700' : (currentScore >= 70 ? 'text-amber-600' : 'text-red-600')}">
              ${currentScore} điểm
            </td>
            <td class="p-3 text-center">
              <button onclick="viewStudentVpHistory('${st.maHS}')" class="text-xs text-blue-600 font-bold hover:underline">
                <i class="fa-solid fa-eye mr-1"></i> Chi tiết
              </button>
            </td>
          </tr>
        `;
      }).join('');

      const historyBody = document.getElementById('violationTableBody');
      const thAction = document.getElementById('thVpAction');
      if (thAction) thAction.classList.toggle('hidden', !canManage);

      const filteredVp = appData.violations.filter(v => vpMatchesPeriod(v, filterYear, filterMonth, filterWeek))
        .sort((a,b) => vpDateISO(b.ngay).localeCompare(vpDateISO(a.ngay)));

      if (filteredVp.length === 0) {
        historyBody.innerHTML = `<tr><td colspan="8" class="p-6 text-center text-slate-400">Không có vi phạm hay khen thưởng nào trong thời gian này!</td></tr>`;
        return;
      }

      historyBody.innerHTML = filteredVp.map((v, idx) => `
        <tr class="hover:bg-slate-50 transition">
          <td class="p-3 text-center font-bold text-slate-400">${idx + 1}</td>
          <td class="p-3 font-bold text-slate-800">${v.hoTen} <span class="text-[10px] text-slate-400 block">${v.maHS}</span></td>
          <td class="p-3 font-semibold text-slate-700">${hrEscape(v.danhMuc || 'Nề nếp')}</td>
          <td class="p-3 text-center">
            <span class="px-2.5 py-0.5 rounded-full font-extrabold text-xs ${v.diem >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}">
              ${v.diem >= 0 ? '+' : ''}${v.diem}
            </span>
          </td>
          <td class="p-3 text-slate-600">${hrEscape(v.chiTiet)}</td>
          <td class="p-3 text-slate-400 text-[11px]">${v.ngay}</td>
          <td class="p-3 text-slate-500 text-[11px] font-medium">${v.nguoiNhap}</td>
          ${canManage ? `
            <td class="p-3 text-center">
              <button onclick="deleteViolationItem('${v.id}')" class="text-red-400 hover:text-red-600 p-1" title="Xóa"><i class="fa-solid fa-trash"></i></button>
            </td>
          ` : ''}
        </tr>
      `).join('');
    };

    window.viewStudentVpHistory = function(maHS) {
      window.switchViolationSubView('history');
      const rows = document.querySelectorAll('#violationTableBody tr');
      rows.forEach(r => {
        r.style.display = r.innerText.includes(maHS) ? '' : 'none';
      });
    };

    window.deleteViolationItem = function(id) {
      if (confirm('Bạn có chắc chắn muốn xóa dòng vi phạm này?')) {
        window.google.script.run.withSuccessHandler(res => {
          if (res.success) window.loadData();
          else alert('Lỗi: ' + res.message);
        }).deleteViolationRecord(id, getAuthToken());
      }
    };

    window.exportVpExcel = function() {
      const filterYear = document.getElementById('filterVpYear').value;
      const filterMonth = document.getElementById('filterVpMonth').value;
      const filterWeek = document.getElementById('filterVpWeek').value;
      let html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="utf-8"><title>Thống Kê Nề Nếp Lớp</title></head>
        <body>
          <h2 style="text-align: center; color: #19376D; font-family: Arial;">BẢNG TỔNG HỢP ĐIỂM NỀ NẾP & THI ĐUA HỌC SINH</h2>
          <p style="text-align: center; font-family: Arial; font-size: 12px;">Năm: ${filterYear === 'all' ? 'Tất cả' : filterYear} | Tháng: ${filterMonth === 'all' ? 'Tất cả' : filterMonth} | Tuần: ${filterWeek === 'all' ? 'Cả tháng' : 'Tuần ' + filterWeek}</p>
          <table border="1" style="border-collapse: collapse; width: 100%; font-family: Arial; font-size: 11px;">
            <tr style="background-color: #19376D; color: #ffffff; font-weight: bold; text-align: center;">
              <th style="padding: 8px;">STT</th><th style="padding: 8px;">Mã HS</th><th style="padding: 8px;">Họ và Tên</th>
              <th style="padding: 8px;">Điểm Gốc</th><th style="padding: 8px;">Tổng Thưởng (+)</th><th style="padding: 8px;">Tổng Phạt (-)</th><th style="padding: 8px;">Điểm Hiện Tại</th>
            </tr>
      `;
      const rows = document.querySelectorAll('#vpSummaryTableBody tr');
      rows.forEach((r, idx) => {
        const cols = r.querySelectorAll('td');
        if (cols.length >= 7) {
          html += `
            <tr style="text-align: center;">
              <td>${idx + 1}</td><td style="mso-number-format:'\\@';">${cols[1].innerText}</td>
              <td style="text-align: left; padding-left: 5px;">${cols[2].innerText}</td>
              <td>${cols[3].innerText}</td><td style="color: green;">${cols[4].innerText}</td>
              <td style="color: red;">${cols[5].innerText}</td><td style="font-weight: bold;">${cols[6].innerText}</td>
            </tr>
          `;
        }
      });
      html += `</table></body></html>`;
      const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ThongKeNenNep_Nam_${filterYear}_Thang_${filterMonth}_Tuan_${filterWeek}.xls`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    // ================= QUAY SỐ & XẾP CHỖ =================
    window.renderLuckyStudentPool = function() {
      const container = document.getElementById('luckyStudentPool');
      if (!container) return;
      container.innerHTML = appData.students.map(s => `
        <label class="flex items-center gap-2 p-1.5 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-purple-50/50">
          <input type="checkbox" checked onchange="updateLuckyPoolCount()" value="${s.maHS}" data-name="${s.hoTen}" class="lucky-student-cb w-3.5 h-3.5 rounded text-purple-600">
          <span class="truncate font-medium">${s.hoTen}</span>
        </label>
      `).join('');
      window.updateLuckyPoolCount();
    };

    window.updateLuckyPoolCount = function() {
      const checked = document.querySelectorAll('.lucky-student-cb:checked').length;
      const countEl = document.getElementById('luckyPoolCount');
      if (countEl) countEl.innerText = checked;
    };

    window.toggleSelectAllLuckyPool = function() {
      isAllLuckyPoolSelected = !isAllLuckyPoolSelected;
      document.querySelectorAll('.lucky-student-cb').forEach(cb => cb.checked = isAllLuckyPoolSelected);
      window.updateLuckyPoolCount();
    };

    window.runLuckyDraw = function() {
      const selectedCheckboxes = Array.from(document.querySelectorAll('.lucky-student-cb:checked'));
      if (selectedCheckboxes.length === 0) { alert('Vui lòng chọn ít nhất 1 học sinh tham gia quay!'); return; }

      const qInput = document.getElementById('luckyQuantity');
      let q = parseInt(qInput.value) || 1;
      if (q > selectedCheckboxes.length) q = selectedCheckboxes.length;

      const candidates = selectedCheckboxes.map(cb => ({ maHS: cb.value, hoTen: cb.getAttribute('data-name') }));
      const resBox = document.getElementById('luckyResultContainer');
      const resList = document.getElementById('luckyResult');
      resBox.classList.remove('hidden');

      let counter = 0;
      const timer = setInterval(() => {
        const temp = [...candidates].sort(() => 0.5 - Math.random()).slice(0, q);
        resList.innerHTML = temp.map(s => `
          <div class="bg-white border border-purple-300 text-purple-800 px-3.5 py-2 rounded-2xl font-bold text-xs shadow-sm flex items-center gap-2 animate-pulse">
            <i class="fa-solid fa-user text-purple-500"></i> ${s.hoTen} <span class="text-[10px] text-slate-400">(${s.maHS})</span>
          </div>
        `).join('');
        counter++;
        if (counter > 10) {
          clearInterval(timer);
          const finalResult = [...candidates].sort(() => 0.5 - Math.random()).slice(0, q);
          resList.innerHTML = finalResult.map((s, idx) => `
            <div class="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-2xl font-extrabold text-xs shadow-md flex items-center gap-2 animate-bounce">
              <span class="bg-white text-purple-700 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">${idx + 1}</span>
              ${s.hoTen} <span class="text-purple-200 text-[10px]">(${s.maHS})</span>
            </div>
          `).join('');
        }
      }, 80);
    };

    function seatEscape(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
    function seatManager() {
      const r = String(groupViewer?.role || currentUser?.role || '').trim().toLowerCase();
      return !!currentUser && (r === 'admin' || r === 'loptruong' || r.includes('lớp trưởng') || r.includes('lop truong'));
    }
    function canEditSeats() { return seatManager() && seatReady && !seatSaving; }
    function blankSeat(i) { return { seatIndex: i, maHS: '', hoTen: '', isPinned: false }; }
    function resetSeatSession() {
      seatEpoch++; seatReadFloor = 0; seatRequestSeq = 0; seatAppliedSeq = 0; seatView = 'student';
      seatCols = 4; seatRows = 6; seatSaved = null; seatReady = false; seatDirty = false; seatSaving = false; seatState = [];
      document.getElementById('seatCols').value = 4;
      document.getElementById('seatRows').value = 6;
      window.renderSeatingDOM();
    }
    function updateSeatControls() {
      const editable = canEditSeats();
      ['seatEditControls','seatSaveControls'].forEach(id => document.getElementById(id)?.classList.toggle('hidden', !seatManager()));
      ['seatCols','seatRows','btnGenerateSeating','btnResetSeats','btnRestoreSeats'].forEach(id => { const el=document.getElementById(id); if(el)el.disabled=!editable; });
      const btn = document.getElementById('btnSaveSeats');
      if(btn)btn.disabled = !editable || !seatDirty;
      const status = document.getElementById('seatSaveStatus');
      if(status) {
        const occupied = seatState.filter(s=>s.maHS).length;
        const prefix = `${occupied}/${seatCols*seatRows} chỗ · `;
        status.textContent = !seatReady ? 'Đang tải sơ đồ (nếu lâu, bấm tải lại)' : prefix + (seatSaving ? 'Đang lưu...' : seatDirty ? 'Có thay đổi chưa lưu' : seatSaved ? 'Đã lưu · ' + new Date(seatSaved.updatedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}) : 'Chưa có sơ đồ lưu');
        status.className = 'text-xs ' + (seatDirty ? 'text-amber-700 font-bold' : 'text-slate-500');
      }
    }
    function applySavedSeating(plan) {
      seatSaved = plan;
      seatCols = plan?.cols || 4; seatRows = plan?.rows || 6;
      const students = new Map(appData.students.map(s=>[String(s.maHS),s]));
      seatState = Array.from({length:seatCols*seatRows}, (_,i)=>{
        const stored=plan?.seats?.[i]; const st=students.get(stored?.maHS);
        return st ? {seatIndex:i,maHS:String(st.maHS),hoTen:st.hoTen,isPinned:stored.isPinned===true} : blankSeat(i);
      });
      document.getElementById('seatCols').value=seatCols;
      document.getElementById('seatRows').value=seatRows;
      seatDirty=false; seatReady=true;
      window.renderSeatingDOM();
    }
    function receiveSeatingPlan(data, seq) {
      if (data.seatingPlan === undefined || seq <= seatReadFloor || seq < seatAppliedSeq || seatSaving || seatDirty) return;
      const plan=data.seatingPlan;
      if(plan!==null && (!Number.isInteger(plan.cols)||plan.cols<1||plan.cols>10||!Number.isInteger(plan.rows)||plan.rows<1||plan.rows>15||!Array.isArray(plan.seats)||plan.seats.length!==plan.cols*plan.rows||typeof plan.revision!=='string'||!plan.revision)) return;
      seatAppliedSeq=seq;
      applySavedSeating(plan);
    }
    function seatChanged() { seatDirty = true; window.renderSeatingDOM(); }
    window.restoreSavedSeating = function() {
      if(!canEditSeats())return;
      if(seatDirty && !confirm('Bỏ thay đổi chưa lưu và tải lại sơ đồ đã lưu?'))return;
      applySavedSeating(seatSaved);
      window.loadData();
    };
    window.saveSeatingPlan = function() {
      if(!canEditSeats() || !seatDirty)return;
      const token=getAuthToken(), epoch=seatEpoch;
      const plan={cols:seatCols,rows:seatRows,seats:seatState.map(s=>({maHS:String(s.maHS||''),isPinned:!!s.isPinned}))};
      seatSaving=true; window.renderSeatingDOM();
      const fail=err=>{if(epoch!==seatEpoch||token!==getAuthToken())return;seatSaving=false;window.renderSeatingDOM();alert(err?.message||'Không lưu được sơ đồ. Thay đổi vẫn được giữ để thử lại.');};
      window.google.script.run.withSuccessHandler(res=>{
        if(epoch!==seatEpoch||token!==getAuthToken())return;
        if(!res?.success){fail(res);return;}
        seatReadFloor=seatRequestSeq; seatSaving=false; applySavedSeating(res.plan);
      }).withFailureHandler(fail).saveClassSeatingPlan(plan,seatSaved?.revision||null,token);
    };
    window.initSeatingGrid = function() {
      if(!canEditSeats())return;
      const colsEl=document.getElementById('seatCols'), rowsEl=document.getElementById('seatRows');
      const cols=Math.min(10,Math.max(1,parseInt(colsEl.value)||4)), rows=Math.min(15,Math.max(1,parseInt(rowsEl.value)||6));
      if(cols===seatCols&&rows===seatRows){colsEl.value=cols;rowsEl.value=rows;return;}
      const lost=seatState.some((s,i)=>s.maHS&&(Math.floor(i/seatCols)>=rows||i%seatCols>=cols));
      if(lost&&!confirm('Thu nhỏ sơ đồ sẽ bỏ các chỗ nằm ngoài kích thước mới. Tiếp tục?')){colsEl.value=seatCols;rowsEl.value=seatRows;return;}
      const oldCols=seatCols, oldRows=seatRows, oldSeats=seatState;
      seatCols=cols; seatRows=rows; colsEl.value=cols; rowsEl.value=rows;
      seatState=Array.from({length:cols*rows},(_,i)=>{
        const r=Math.floor(i/cols),c=i%cols;
        return r<oldRows&&c<oldCols&&oldSeats[r*oldCols+c]?{...oldSeats[r*oldCols+c],seatIndex:i}:blankSeat(i);
      });
      seatChanged();
    };

    function seatIndexForView(r,c,cols,rows,view) {
      return view==='teacher' ? (rows-1-r)*cols+(cols-1-c) : r*cols+c;
    }
    const seatGroupColors = ['#356c9e','#25806e','#8963a5','#a47731','#a15a66','#437e87','#6877ac','#807341','#85668a','#547e58','#5c7188','#8e6b50'];
    window.setSeatView = function(view) {
      if(view!=='student' && view!=='teacher')return;
      if(seatView===view)return;
      seatView=view;
      window.renderSeatingDOM();
      const scroller=document.getElementById('seatingGridContainer');
      if(scroller){scroller.scrollTop=0;scroller.scrollLeft=0;}
    };
    window.renderSeatingDOM = function() {
      const container = document.getElementById('seatingPlan');
      if (!container) return;
      const canManage = canEditSeats();
      updateSeatControls();
      const snapshot=seatExportSnapshot();
      const map=document.getElementById('seatMap');
      map.dataset.view=seatView;
      map.style.setProperty('--seat-map-min',`${seatCols*134+(seatCols-1)*8}px`);
      container.style.gridTemplateColumns=`repeat(${seatCols},minmax(134px,1fr))`;
      document.getElementById('seatClassLabel').textContent=snapshot.classLabel;
      document.getElementById('seatViewStudent').setAttribute('aria-pressed',String(seatView==='student'));
      document.getElementById('seatViewTeacher').setAttribute('aria-pressed',String(seatView==='teacher'));
      document.getElementById('seatViewHint').textContent=(seatView==='teacher'?'Từ bục giảng nhìn xuống':'Từ cuối lớp nhìn lên')+(canManage?' · Bấm tên để đổi chỗ':'');
      if(!seatReady){container.innerHTML='';return;}
      const cards=[];
      for(let r=0;r<seatRows;r++)for(let c=0;c<seatCols;c++) {
        const idx=seatIndexForView(r,c,seatCols,seatRows,seatView);
        const seat=seatState[idx]||blankSeat(idx), info=snapshot.seats[idx];
        const groupText=info.group?'Tổ '+info.group:'Chưa phân tổ';
        const groupColor=info.group?seatGroupColors[info.group-1]:'#64748b';
        const label=info.name||'—';
        const nameMarkup=seatEscape(label);
        const pinLabel=info.pinned?'Bỏ ghim vị trí':'Ghim vị trí';
        const options=canManage?appData.students.map(st=>`<option value="${seatEscape(st.maHS)}" ${String(st.maHS)===String(seat.maHS)?'selected':''}>${seatEscape(st.hoTen)}</option>`).join(''):'';
        cards.push(`<div class="seat-tile${info.occupied?'':' seat-empty'}" data-seat-index="${idx}">
          <div class="seat-top"><span ${info.occupied?`class="seat-group" style="color:${groupColor}"`:''}>${info.occupied?seatEscape(groupText):''}</span>
          ${info.occupied&&canManage?`<button type="button" class="seat-pin" onclick="togglePinSeat(${idx})" aria-label="${pinLabel}" title="${pinLabel}" aria-pressed="${info.pinned}"><i class="fa-solid fa-thumbtack" aria-hidden="true"></i></button>`:info.pinned?'<span class="seat-pin-dot" title="Chỗ ghim cố định">●</span>':''}</div>
          <div class="seat-name${canManage?' seat-name-edit':''}">${nameMarkup}${canManage?`<i class="fa-solid fa-chevron-down seat-chevron" aria-hidden="true"></i><select aria-label="${seatEscape(info.name?'Đổi chỗ: '+info.name:'Chọn học sinh vào chỗ trống')}" onchange="onManualSelectSeat(${idx}, this.value)"><option value="">-- Trống --</option>${options}</select>`:''}</div>
          <div class="seat-role">${seatEscape(info.role)}</div>
        </div>`);
      }
      container.innerHTML=cards.join('');
    };

    window.onManualSelectSeat = function(seatIdx, maHS) {
      if(!canEditSeats() || !seatState[seatIdx])return;
      if (!maHS) {
        seatState[seatIdx] = { ...seatState[seatIdx], maHS: '', hoTen: '', isPinned: false };
      } else {
        const student = appData.students.find(s => s.maHS === maHS);
        if (student) {
          seatState.forEach((s, i) => {
            if (i !== seatIdx && s.maHS === maHS) { s.maHS = ''; s.hoTen = ''; s.isPinned = false; }
          });
          seatState[seatIdx] = { ...seatState[seatIdx], maHS: student.maHS, hoTen: student.hoTen, isPinned: true };
        }
      }
      seatChanged();
    };

    window.togglePinSeat = function(seatIdx) {
      if(!canEditSeats() || !seatState[seatIdx])return;
      if (!seatState[seatIdx].maHS) { alert('Vui lòng chọn học sinh trước khi ghim cố định!'); return; }
      seatState[seatIdx].isPinned = !seatState[seatIdx].isPinned;
      seatChanged();
    };

    window.randomizeUnpinnedSeats = function() {
      if(!canEditSeats())return;
      const pinnedMaHSList = seatState.filter(s => s.isPinned && s.maHS).map(s => s.maHS);
      const availableStudents = appData.students.filter(s => !pinnedMaHSList.includes(s.maHS));
      const shuffled = [...availableStudents].sort(() => 0.5 - Math.random());

      let studentIdx = 0;
      seatState.forEach(seat => {
        if (!seat.isPinned) {
          if (studentIdx < shuffled.length) {
            seat.maHS = shuffled[studentIdx].maHS;
            seat.hoTen = shuffled[studentIdx].hoTen;
            studentIdx++;
          } else {
            seat.maHS = '';
            seat.hoTen = '';
          }
        }
      });
      seatChanged();
    };

    window.resetAllSeats = function() {
      if(!canEditSeats())return;
      if (confirm('Bạn có muốn đặt lại toàn bộ sơ đồ chỗ ngồi về trạng thái trống?')) {
        seatState.forEach(seat => { seat.maHS = ''; seat.hoTen = ''; seat.isPinned = false; });
        seatChanged();
      }
    };

    function seatExportSnapshot() {
      const cfg = appData.appConfig || {};
      const classLabel = String(cfg.headerSlogan || '').split(' - ')[0].trim() || 'Lớp học';
      const students = new Map(appData.students.map(s => [String(s.maHS), s]));
      const roleNames = { loptruong:'Lớp trưởng', bithu:'Bí thư', lopphohoctap:'LP học tập', lopphokyluat:'LP kỷ luật', loppholaodong:'LP lao động', lopphovannghe:'LP văn nghệ', thuquy:'Thủ quỹ', lopphovanthemy:'LP văn thể mỹ', lpvanthemy:'LP văn thể mỹ', lphoctap:'LP học tập', lpkyluat:'LP kỷ luật' };
      const normalize = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]/g,'');
      return {
        classLabel, brand: String(cfg.brandTitle || 'MR Vy'),
        date: new Date().toLocaleDateString('vi-VN', {timeZone:'Asia/Ho_Chi_Minh'}),
        cols: seatCols, rows: seatRows, dirty: seatDirty,
        seats: Array.from({length:seatCols*seatRows}, (_,i) => {
          const seat = seatState[i] || blankSeat(i);
          const st = students.get(String(seat.maHS));
          const occupied = !!seat.maHS;
          const rawRole = String(st?.role || '').trim();
          const key = normalize(rawRole);
          let role = !key || key === 'student' || key === 'hocsinh' ? '' : (roleNames[key] || (key === 'admin' ? 'GVCN' : rawRole));
          if (st?.isToTruong === true) role = role ? role + ' · Tổ trưởng' : 'Tổ trưởng';
          const group = Number(st?.toSo);
          return { name:occupied ? String(st?.hoTen || seat.hoTen || '') : '', occupied, group: Number.isInteger(group)&&group>=1&&group<=12 ? group : null, role:occupied ? role : '', pinned:occupied&&!!seat.isPinned };
        })
      };
    }

    function seatImageCanvas(snapshot, view) {
      const { cols, rows, seats } = snapshot;
      const cw = 224, ch = 116, gap = 12, margin = 32;
      const width = Math.max(780, margin*2 + cols*cw+(cols-1)*gap);
      const height = 184 + rows*ch+(rows-1)*gap+74;
      const scale = Math.min(2, Math.sqrt(14000000/(width*height)), 4096/Math.max(width,height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width*scale); canvas.height = Math.round(height*scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.scale(canvas.width/width, canvas.height/height);
      ctx.textBaseline = 'middle';
      const family = 'Arial, "Segoe UI", sans-serif';
      function font(size, weight=400) { ctx.font = `${weight} ${size}px ${family}`; }
      function round(x,y,w,h,r,fill,stroke) {
        ctx.beginPath(); ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
        if(fill){ctx.fillStyle=fill;ctx.fill();} if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
      }
      function label(text,x,y,size,color,weight=400,align='left') {
        font(size,weight);ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(String(text),x,y);
      }
      function fit(text, maxWidth, maxSize, minSize, weight, maxLines) {
        text = String(text || '').trim().replace(/\s+/g,' ');
        const wrap = () => {
          const lines=[];let line='';
          for(const word of text.split(' ')) {
            const next = line ? line+' '+word : word;
            if(ctx.measureText(next).width<=maxWidth){line=next;continue;}
            if(line){lines.push(line);line='';}
            if(ctx.measureText(word).width<=maxWidth){line=word;continue;}
            for(const char of Array.from(word)) { if(line&&ctx.measureText(line+char).width>maxWidth){lines.push(line);line='';}line+=char; }
          }
          if(line)lines.push(line);return lines;
        };
        for(let size=maxSize;size>=minSize;size--) {font(size,weight);const lines=wrap();if(lines.length<=maxLines)return {size,lines};}
        font(minSize,weight);const lines=wrap();if(lines.length>maxLines){const rest=lines.slice(maxLines-1).join(' ');lines.length=maxLines;let last=rest;while(last&&ctx.measureText(last+'…').width>maxWidth)last=Array.from(last).slice(0,-1).join('');lines[maxLines-1]=last+'…';}return {size:minSize,lines};
      }
      const groupColors=['#356c9e','#25806e','#8963a5','#a47731','#a15a66','#437e87','#6877ac','#807341','#85668a','#547e58','#5c7188','#8e6b50'];
      ctx.fillStyle='#f6f8fa';ctx.fillRect(0,0,width,height);
      ctx.fillStyle='#234e63';ctx.fillRect(0,0,width,7);
      label('SƠ ĐỒ LỚP HỌC',width/2,41,30,'#17384b',700,'center');
      const subtitle=fit(snapshot.classLabel+'  ·  '+(view==='teacher'?'Góc nhìn giáo viên':'Góc nhìn học sinh'),width-2*margin,19,13,600,1);
      label(subtitle.lines[0]||'',width/2,76,subtitle.size,'#425b68',600,'center');
      const occupied=seats.filter(s=>s.occupied).length;
      label(`${occupied}/${seats.length} chỗ đã xếp  •  ${snapshot.date}${snapshot.dirty?'  •  Bản chưa lưu':''}`,width/2,103,13,'#64748b',400,'center');
      const gridW=cols*cw+(cols-1)*gap, gridX=(width-gridW)/2;
      const gridTop=view==='student'?184:128;
      const gridBottom=gridTop+rows*ch+(rows-1)*gap;
      const deskY=view==='student'?128:gridBottom+14;
      round(gridX,deskY,gridW,40,8,'#e4edf0','#c3d5dc');
      const desk=fit('BỤC GIẢNG  /  BÀN GIÁO VIÊN',gridW-16,15,10,700,1);
      label(desk.lines[0]||'',width/2,deskY+20,desk.size,'#234e63',700,'center');
      for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
        const index=seatIndexForView(r,c,cols,rows,view);
        const s=seats[index];
        const x=gridX+c*(cw+gap), y=gridTop+r*(ch+gap);
        const groupColor=s.group?groupColors[s.group-1]:'#64748b';
        round(x,y,cw,ch,10,s.occupied?'#ffffff':'#edf1f4',s.occupied?'#cbd5e1':'#dbe2e8');
        if(!s.occupied){label('—',x+cw/2,y+ch/2,20,'#9ca9b5',400,'center');continue;}
        const groupText=s.group?'Tổ '+s.group:'Chưa phân tổ';
        round(x+10,y+9, s.group?53:94,21,5,'#f1f5f7');
        label(groupText,x+17,y+20,12,groupColor,700);
        if(s.pinned){ctx.beginPath();ctx.arc(x+cw-13,y+19,3.5,0,Math.PI*2);ctx.fillStyle='#b88731';ctx.fill();}
        const name=fit(s.name,cw-20,19,13,700,2);
        const nameCenter=59;
        name.lines.forEach((line,i)=>label(line,x+cw/2,y+nameCenter+(i-(name.lines.length-1)/2)*(name.size+3),name.size,'#172d3a',700,'center'));
        if(s.role){const role=fit(s.role,cw-20,12,10,600,2);role.lines.forEach((line,i)=>label(line,x+cw-11,y+ch-12-(role.lines.length-1-i)*(role.size+2),role.size,'#b91c1c',600,'right'));}
      }
      const footerY=(view==='student'?gridBottom:deskY+40)+29;
      const brand=fit(snapshot.brand,width/2-margin,12,10,600,1);
      label(brand.lines[0]||'',margin,footerY,brand.size,'#64748b',600);
      label(seats.some(s=>s.pinned)?'●  Chỗ ghim cố định':'',width-margin,footerY,12,'#8b642a',400,'right');
      return canvas;
    }

    async function exportOneSeatingView(snapshot, view, fileSuffix) {
      const canvas = seatImageCanvas(snapshot, view);
      const blob = await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG export failed')),'image/png'));
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      const safeClass=String(snapshot.classLabel || 'lop').replace(/[^a-zA-Z0-9_-]+/g,'_');
      a.href=url;a.download=`so_do_lop_${safeClass}_${fileSuffix}.png`;
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
    }

    window.exportSeatingImages = async function() {
      if(!seatManager() || !seatReady || seatSaving)return;
      const btn=document.getElementById('btnExportSeatImages');
      if(btn?.disabled)return;
      const oldHtml=btn?.innerHTML;
      const snapshot=seatExportSnapshot(), epoch=seatEpoch;
      if(btn){btn.disabled=true;btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Đang xuất ảnh...';}
      try {
        await exportOneSeatingView(snapshot,'teacher','goc_nhin_giao_vien');
        await new Promise(r=>setTimeout(r,350));
        if(epoch===seatEpoch && seatManager())await exportOneSeatingView(snapshot,'student','goc_nhin_hoc_sinh');
      }catch(e){alert('Không xuất được ảnh sơ đồ lớp. Vui lòng thử lại.');}
      finally{if(btn){btn.innerHTML=oldHtml;btn.disabled=false;}}
    };

    // ================= QUỸ LỚP =================
    window.openCreateFundModal = function(type) {
      document.getElementById('fundType').value = type;
      document.getElementById('fundTitle').value = '';
      document.getElementById('fundAmount').value = '';
      document.getElementById('fundDeadline').value = '';

      const modalTitle = document.getElementById('fundModalTitle');
      const amountLabel = document.getElementById('fundAmountLabel');
      const deadlineBox = document.getElementById('fundDeadlineContainer');

      if (type === 'THU') {
        modalTitle.innerHTML = '<i class="fa-solid fa-hand-holding-dollar text-purple-600"></i> Tạo Khoản Thu Từ Học Sinh';
        amountLabel.innerHTML = 'Số tiền mỗi học sinh cần nộp (VNĐ) <span class="text-red-500">*</span>';
        deadlineBox.classList.remove('hidden');
      } else if (type === 'CHI') {
        modalTitle.innerHTML = '<i class="fa-solid fa-money-bill-transfer text-rose-600"></i> Tạo Khoản Chi Tiêu';
        amountLabel.innerHTML = 'Tổng số tiền chi (VNĐ) <span class="text-red-500">*</span>';
        deadlineBox.classList.add('hidden');
      } else {
        modalTitle.innerHTML = '<i class="fa-solid fa-gift text-amber-500"></i> Ghi Nhận Quỹ Thưởng Khác / Tài Trợ';
        amountLabel.innerHTML = 'Số tiền thưởng nhận được (VNĐ) <span class="text-red-500">*</span>';
        deadlineBox.classList.add('hidden');
      }
      document.getElementById('fundCreateModal').classList.remove('hidden');
    };

    window.closeCreateFundModal = function() {
      document.getElementById('fundCreateModal').classList.add('hidden');
    };

    window.submitCreateFund = function() {
      const type = document.getElementById('fundType').value;
      const title = document.getElementById('fundTitle').value.trim();
      const amount = parseFloat(document.getElementById('fundAmount').value) || 0;
      const deadline = document.getElementById('fundDeadline').value;

      if (!title) { alert('Vui lòng nhập nội dung!'); return; }
      if (amount <= 0) { alert('Vui lòng nhập số tiền hợp lệ (> 0)!'); return; }

      const fundObj = {
        loai: type,
        tenKhoan: title,
        soTien: amount,
        hanDong: deadline ? deadline.split('-').reverse().join('/') : 'Không thời hạn',
        nguoiNhap: currentUser.hoTen + ' (' + currentUser.role + ')'
      };

      const btn = document.getElementById('btnSubmitCreateFund');
      btn.innerText = 'Đang tạo...';
      btn.disabled = true;

      window.google.script.run.withSuccessHandler(res => {
        btn.innerText = 'Xác nhận tạo';
        btn.disabled = false;
        if (res.success) {
          window.closeCreateFundModal();
          window.loadData();
        } else alert('Lỗi: ' + res.message);
      }).createFundTransaction(fundObj, getAuthToken());
    };

    window.renderFunds = function() {
      const r = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
      const isAdmin = (r === 'admin');
      const isThuQuy = (r === 'thuquy' || r.includes('thủ quỹ') || r.includes('thu quy'));
      const canManageFund = (isAdmin || isThuQuy);

      let totalCollected = 0;
      let totalBonus = 0;
      let totalSpent = 0;
      let hasMyPendingFund = false;

      const thuItems = [];
      const otherItems = [];

      appData.funds.forEach(f => {
        if (f.loai === 'THU') {
          thuItems.push(f);
          totalCollected += (f.daDong.length * f.soTien);
          const isPaidByMe = f.daDong.some(m => String(m).toLowerCase() === String(currentUser.username).toLowerCase());
          if (!isPaidByMe && !isAdmin) hasMyPendingFund = true;
        } else if (f.loai === 'CHI') {
          otherItems.push(f);
          totalSpent += f.soTien;
        } else if (f.loai === 'THUONG') {
          otherItems.push(f);
          totalBonus += f.soTien;
        }
      });

      const currentBalance = totalCollected + totalBonus - totalSpent;

      document.getElementById('statFundCollected').innerText = totalCollected.toLocaleString() + ' đ';
      document.getElementById('statFundBonus').innerText = totalBonus.toLocaleString() + ' đ';
      document.getElementById('statFundSpent').innerText = totalSpent.toLocaleString() + ' đ';
      document.getElementById('statFundBalance').innerText = currentBalance.toLocaleString() + ' đ';

      const fundBadge = document.getElementById('sidebarFundBadge');
      if (fundBadge) fundBadge.classList.toggle('hidden', !hasMyPendingFund);
      const bnavBadgeFund = document.getElementById('bnavBadgeFund');
      if (bnavBadgeFund) bnavBadgeFund.classList.toggle('hidden', !hasMyPendingFund);

      const otherTbody = document.getElementById('fundOtherTransactionTableBody');
      const thOtherAction = document.getElementById('thFundOtherAction');
      if (thOtherAction) thOtherAction.classList.toggle('hidden', !isAdmin);

      if (otherItems.length === 0) {
        otherTbody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-slate-400">Chưa có giao dịch chi tiêu hoặc quỹ thưởng nào!</td></tr>`;
      } else {
        otherTbody.innerHTML = otherItems.map((item, idx) => `
          <tr class="hover:bg-slate-50 transition">
            <td class="p-2.5 text-center font-bold text-slate-400">${idx + 1}</td>
            <td class="p-2.5">
              <span class="px-2 py-0.5 rounded-full font-extrabold text-[11px] ${item.loai === 'CHI' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}">
                ${item.loai === 'CHI' ? '➖ KHOẢN CHI' : '➕ THƯỞNG KHÁC'}
              </span>
            </td>
            <td class="p-2.5 font-bold text-slate-800">${item.tenKhoanThu}</td>
            <td class="p-2.5 text-right font-mono font-bold text-xs sm:text-sm ${item.loai === 'CHI' ? 'text-rose-600' : 'text-emerald-700'}">
              ${item.loai === 'CHI' ? '-' : '+'}${item.soTien.toLocaleString()} đ
            </td>
            <td class="p-2.5 text-slate-400 text-[11px]">${item.ngayTao}</td>
            <td class="p-2.5 text-slate-600 text-[11px] font-medium">${item.nguoiNhap}</td>
            ${isAdmin ? `
              <td class="p-2.5 text-center">
                <button onclick="deleteFundAction('${item.id}')" class="text-red-400 hover:text-red-600 p-1" title="Xóa"><i class="fa-solid fa-trash"></i></button>
              </td>
            ` : ''}
          </tr>
        `).join('');
      }

      const thuContainer = document.getElementById('fundCollectionList');
      if (thuItems.length === 0) {
        thuContainer.innerHTML = `<div class="bg-white p-6 rounded-2xl border text-center text-slate-400 text-xs font-medium">Chưa có khoản thu nào!</div>`;
      } else {
        thuContainer.innerHTML = thuItems.map(f => {
          const totalStudents = appData.students.length;
          const paidCount = f.daDong.length;
          const isPaidByMe = f.daDong.some(m => String(m).toLowerCase() === String(currentUser.username).toLowerCase());
          const isAllPaid = (totalStudents > 0 && paidCount === totalStudents);

          let cardStyle = 'border-slate-200 bg-white shadow-sm';
          let myStatusBadge = '';

          if (isAdmin) {
            if (isAllPaid) {
              cardStyle = 'border-2 border-emerald-500 bg-emerald-50/15 shadow-sm';
              myStatusBadge = `<span class="bg-emerald-600 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1 shadow-sm"><i class="fa-solid fa-circle-check"></i> Đã thu đủ 100%</span>`;
            } else {
              cardStyle = 'border-2 border-purple-500 bg-purple-50/15 shadow-sm';
              myStatusBadge = `<span class="bg-purple-600 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1 shadow-sm"><i class="fa-solid fa-clock"></i> Đang thu (${paidCount}/${totalStudents})</span>`;
            }
          } else {
            if (!isPaidByMe) {
              cardStyle = 'urgent-blink';
              myStatusBadge = `<span class="bg-red-600 text-white font-extrabold px-3 py-1 rounded-full text-xs animate-pulse tracking-wide flex items-center gap-1 shadow-sm"><i class="fa-solid fa-triangle-exclamation"></i> Bạn chưa đóng!</span>`;
            } else {
              cardStyle = 'border-2 border-emerald-400 bg-emerald-50/20 shadow-sm';
              myStatusBadge = `<span class="bg-emerald-600 text-white font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1"><i class="fa-solid fa-check"></i> Đã nộp xong</span>`;
            }
          }

          return `
            <div class="rounded-3xl p-5 border ${cardStyle} transition flex flex-col justify-between">
              <div>
                <div class="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h4 class="font-extrabold text-slate-800 text-base leading-snug">${f.tenKhoanThu}</h4>
                    <div class="text-xs text-slate-500 mt-1">
                      Mỗi bạn: <b class="text-purple-700 font-bold">${f.soTien.toLocaleString()} VNĐ</b> | Hạn: <span class="font-semibold text-slate-700">${f.hanDong}</span>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 flex-shrink-0">
                    ${myStatusBadge}
                    ${isAdmin ? `<button onclick="deleteFundAction('${f.id}')" class="text-slate-300 hover:text-red-500 text-sm p-1" title="Xóa khoản thu"><i class="fa-solid fa-trash"></i></button>` : ''}
                  </div>
                </div>

                <div class="mt-4 pt-3 border-t border-slate-100">
                  <div class="flex items-center justify-between mb-2">
                    <span class="text-xs font-bold text-slate-600 uppercase">
                      Danh Sách Nộp Quỹ (${paidCount}/${totalStudents} bạn đã đóng)
                    </span>
                    ${canManageFund ? `
                      <button onclick="saveBatchFundPayment('${f.id}')" class="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1">
                        <i class="fa-solid fa-floppy-disk"></i> Lưu Danh Sách Nộp Tiền
                      </button>
                    ` : ''}
                  </div>

                  <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-200">
                    ${appData.students.map(s => {
                      const isPaid = f.daDong.some(m => String(m).toLowerCase() === String(s.maHS).toLowerCase());
                      return `
                        <label class="flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${isPaid ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-bold' : 'bg-white border-slate-200 text-slate-600'}">
                          <input type="checkbox" data-fund="${f.id}" value="${s.maHS}" ${isPaid ? 'checked' : ''} ${canManageFund ? '' : 'disabled'} class="fund-student-cb-${f.id} w-3.5 h-3.5 rounded text-emerald-600">
                          <span class="truncate">${s.hoTen}</span>
                        </label>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>

              <div class="mt-3 pt-2 text-[11px] text-slate-400 flex justify-between">
                <span>Tạo bởi: <b>${f.nguoiNhap}</b></span>
                <span>Ngày tạo: ${f.ngayTao || '---'}</span>
              </div>
            </div>
          `;
        }).join('');
      }
    };

    window.saveBatchFundPayment = function(fundId) {
      const checkboxes = document.querySelectorAll(`.fund-student-cb-${fundId}:checked`);
      const paidArray = [];
      checkboxes.forEach(cb => paidArray.push(cb.value));

      window.google.script.run.withSuccessHandler(res => {
        if (res.success) window.loadData();
        else alert('Lỗi: ' + res.message);
      }).updateFundPaidList(fundId, paidArray, getAuthToken());
    };

    window.deleteFundAction = function(fundId) {
      if (confirm('Bạn có chắc chắn muốn xóa mục giao dịch quỹ này?')) {
        window.google.script.run.withSuccessHandler(res => {
          if (res.success) window.loadData();
          else alert('Lỗi: ' + res.message);
        }).deleteFundTransaction(fundId, getAuthToken());
      }
    };

    let hrData = null, hrRequest = 0, hrBusy = false, hrDirty = false;
    const hrEl = id => document.getElementById(id);
    const hrEscape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const hrFields = {positives:'hrPositives',limitations:'hrLimitations',plan:'hrPlan',requests:'hrRequests'};
    const hrLabels = {draft:'Bản nháp',submitted:'Chờ GVCN duyệt',approved:'Đã duyệt',returned:'Cần bổ sung'};
    const hrRole = v => String(v || '').replace(/lopphohoctap/gi,'Lớp phó học tập').replace(/lopphokyluat/gi,'Lớp phó kỷ luật').replace(/loppholaodong/gi,'Lớp phó lao động').replace(/lopphovannghe/gi,'Lớp phó văn nghệ').replace(/loptruong/gi,'Lớp trưởng').replace(/bithu/gi,'Bí thư').replace(/thuquy/gi,'Thủ quỹ').replace(/admin/gi,'GVCN').replace(/STUDENT\s*\/\s*/gi,'');
    function hrCanAccess() {
      if (!groupViewer) return false;
      const r=String(groupViewer.role||'').toLowerCase();
      return r==='admin'||/^(loptruong|bithu|lopphohoctap|lopphokyluat|loppholaodong|lopphovannghe|thuquy)$/.test(r)||/lớp trưởng|lop truong|bí thư|bi thu|học tập|hoc tap|kỷ luật|ky luat|trật tự|trat tu|thủ quỹ|thu quy|lớp phó lao động|lop pho lao dong|lớp phó văn nghệ|lop pho van nghe/.test(r)||!!(groupViewer.isToTruong&&groupViewer.toSo);
    }
    function hrToday() { return new Date(Date.now()+7*3600000).toISOString().slice(0,10); }
    function hrDateText(d) { return d.split('-').reverse().join('/'); }
    function hrEndText(p) { const d=new Date(p.end+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-1);return hrDateText(d.toISOString().slice(0,10)); }
    function hrPeriodText(p) { return (p.kind==='week'?'Tuần ':'Tháng '+p.start.slice(5,7)+'/'+p.start.slice(0,4)+' • ')+hrDateText(p.start)+' – '+hrEndText(p); }
    function hrStatsLines(s) {
      return [['Học sinh hiện tại',s.students],['Lượt cộng / trừ học tập',s.bonusCount+' / '+s.deductionCount],['Điểm cộng / trừ học tập',s.bonusPoints+' / '+s.deductionPoints],['Vi phạm / ghi nhận tốt',s.violations+' / '+s.good],['Nhiệm vụ trong kỳ',s.tasks],['Lượt đã xong / được giao',s.done+' / '+s.assigned],...(s.timing?[['Đúng hạn / nộp trễ',s.timing.onTime+' / '+s.timing.late],['Quá hạn chưa xong / còn hạn',s.timing.overdue+' / '+s.timing.pending],['Không rõ thời điểm / không hạn',s.timing.unknown+' / '+s.timing.noDeadline]]:[]),['Có minh chứng / yêu cầu',s.proofAttached+' / '+s.proofRequired],...(s.scope===null?[['Khoản thu tạo trong kỳ',s.fundItems],['Chi / thưởng khác (đ)',Number(s.expenses).toLocaleString('vi-VN')+' / '+Number(s.rewards).toLocaleString('vi-VN')]]:[])];
    }
    const hrStatsNote = 'Nhiệm vụ tính theo hạn chót hiện tại (không có hạn thì theo ngày tạo); hết hạn lúc 24h theo giờ Việt Nam. Dữ liệu cũ đã xong nhưng thiếu thời điểm: không rõ. Số liệu tính theo lượt giao, tại lúc thống kê; tổ theo thành viên hiện tại. Minh chứng tính theo file đã nộp.';
    function renderHrTiming(rows) {
      const panel=hrEl('hrTimingDetail');
      panel.classList.remove('hidden');
      const sorted=[...(rows||[])].sort((a,b)=>b.overdue-a.overdue||b.late-a.late||a.name.localeCompare(b.name,'vi'));
      const heads=['Học sinh','Đúng hạn','Nộp trễ','Quá hạn chưa xong','Còn hạn','Không rõ','Không hạn'];
      hrEl('hrTimingStudents').innerHTML=sorted.length?'<table class="w-full text-left text-xs whitespace-nowrap"><thead class="bg-slate-100"><tr>'+heads.map((h,i)=>'<th class="p-2 '+(i?'text-center':'')+'">'+hrEscape(h)+'</th>').join('')+'</tr></thead><tbody>'+sorted.map(r=>'<tr class="border-t"><td class="p-2 font-semibold">'+hrEscape(r.name)+'</td>'+['onTime','late','overdue','pending','unknown','noDeadline'].map(k=>'<td class="p-2 text-center '+(r[k]&&k==='overdue'?'font-bold text-red-700':r[k]&&k==='onTime'?'font-bold text-emerald-700':'')+'">'+hrEscape(r[k]||'–')+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p class="text-slate-500">Không có nhiệm vụ trong kỳ.</p>';
    }
    window.renderHrSupport = function() {
      if (!hrData?.access.admin) return;
      const filter=hrEl('hrSupportFilter').value;
      const fold=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
      const q=fold(hrEl('hrSupportSearch').value.trim());
      const rows=hrData.supportStudents||[];
      const visible=rows.filter(r=>{
        const match=!q||fold(r.name+' '+r.id+' tổ '+(r.group||'')).includes(q);
        return match&&(filter==='all'||(filter==='positive'&&r.positive>0)||(filter==='attention'&&(r.deduction||r.violations||r.late||r.overdue.length))||(filter==='overdue'&&r.overdue.length));
      });
      hrEl('hrSupportCount').textContent='('+rows.length+' HS có ghi nhận)';
      const heads=['Học sinh','Ghi nhận tốt','Trừ học tập','Vi phạm','Nộp trễ','Quá hạn chưa xong'];
      hrEl('hrSupportRows').innerHTML=visible.length?'<table class="w-full text-left text-xs"><thead class="bg-slate-100"><tr>'+heads.map((h,i)=>'<th class="p-2 '+(i?'text-center':'')+'">'+hrEscape(h)+'</th>').join('')+'</tr></thead><tbody>'+visible.map(r=>'<tr class="border-t align-top"><td class="p-2 font-semibold">'+hrEscape(r.name)+'<div class="text-slate-500 font-normal">'+(r.group?'Tổ '+hrEscape(r.group):'Chưa phân tổ')+'</div></td>'+[r.positive,r.deduction,r.violations,r.late].map((n,i)=>'<td class="p-2 text-center '+(n?(i?'text-amber-700':'text-emerald-700'):'text-slate-400')+'">'+hrEscape(n||'–')+'</td>').join('')+'<td class="p-2 text-center">'+(r.overdue.length?'<details><summary class="cursor-pointer font-bold text-red-700">'+r.overdue.length+'</summary><div class="text-left space-y-1 mt-1">'+r.overdue.map(t=>'<div>'+hrEscape(t.title)+' • '+hrEscape(hrDateText(t.deadline))+'</div>').join('')+'</div></details>':'–')+'</td></tr>').join('')+'</tbody></table>':'<p class="text-slate-500 py-2">Không có ghi nhận phù hợp.</p>';
    };
    function renderHrPrevious(res) {
      hrEl('hrPreviousPanel').classList.remove('hidden');
      hrEl('hrPreviousLabel').textContent=' • '+hrPeriodText(res.previous);
      hrEl('hrPreviousRows').innerHTML=(res.previousPlans||[]).map(r=>'<div class="border rounded-lg p-2"><b>'+hrEscape(r.author_name)+' – '+hrEscape(hrRole(r.author_role))+'</b><div class="whitespace-pre-wrap mt-1">'+hrEscape(r.plan)+'</div></div>').join('')||'<p class="text-slate-500">Kỳ trước chưa có kế hoạch được duyệt.</p>';
    }
    function clearHrExtras() {
      for(const id of ['hrSupportPanel','hrPreviousPanel']){hrEl(id).classList.add('hidden');hrEl(id).open=false;}
      for(const id of ['hrSupportRows','hrSupportCount','hrPreviousRows','hrPreviousLabel'])hrEl(id).textContent='';
      hrEl('hrSupportFilter').value='all';hrEl('hrSupportSearch').value='';
    }
    function resetHomeroom() {
      hrData=null;hrRequest++;hrBusy=false;hrDirty=false;clearHrExtras();
      ['hrStats','hrReports','hrProgress','hrStatus','hrPeriod','hrStatsNote','hrFeedback','hrOwnStatus'].forEach(id=>{hrEl(id).textContent='';});
      Object.values(hrFields).forEach(id=>hrEl(id).value='');
      ['hrForm','hrAdmin','hrTimingDetail','hrClosePanel'].forEach(id=>hrEl(id).classList.add('hidden'));
      hrEl('hrTimingStudents').textContent='';hrEl('hrTimingDetail').open=false;
      hrEl('hrDate').value='';hrEl('hrKind').value='week';
    }
    Object.values(hrFields).forEach(id=>hrEl(id).addEventListener('input',()=>{hrDirty=true;}));
    function hrConfirmDiscard() { return !hrDirty || confirm('Nội dung chưa lưu. Bỏ thay đổi và tải kỳ báo cáo?'); }
    window.changeHomeroomPeriod = function() {
      if (!hrConfirmDiscard()) {if(hrData){hrEl('hrKind').value=hrData.period.kind;hrEl('hrDate').value=hrData.period.start;}return;}
      hrDirty=false;window.loadHomeroom();
    };
    window.shiftHomeroom = function(delta) {
      if(hrBusy||!hrConfirmDiscard())return;
      const d=new Date((hrData?.period.start||hrEl('hrDate').value||hrToday())+'T00:00:00Z');
      if(hrEl('hrKind').value==='month'){d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+delta);}else d.setUTCDate(d.getUTCDate()+delta*7);
      hrEl('hrDate').value=d.toISOString().slice(0,10);hrDirty=false;window.loadHomeroom();
    };
    window.loadHomeroom = async function(force=false) {
      if (!hrCanAccess() || hrBusy) return;
      if(!force&&!hrConfirmDiscard())return;
      const seq=++hrRequest, token=getAuthToken();hrDirty=false;hrData=null;clearHrExtras();
      hrEl('hrStatus').textContent='Đang tổng hợp số liệu...';hrEl('hrStats').textContent='';hrEl('hrPeriod').textContent='';hrEl('hrStatsNote').textContent='';
      hrEl('hrForm').classList.add('hidden');hrEl('hrAdmin').classList.add('hidden');hrEl('hrClosePanel').classList.add('hidden');hrEl('hrTimingDetail').classList.add('hidden');hrEl('hrTimingStudents').textContent='';
      if(!hrEl('hrDate').value)hrEl('hrDate').value=hrToday();
      try {
        const res=await actions.getHomeroomReport(hrEl('hrKind').value,hrEl('hrDate').value,token);
        if(seq!==hrRequest||token!==getAuthToken())return;
        if(!res.success)throw Error(res.message);
        hrData=res;hrEl('hrDate').value=res.period.start;hrEl('hrPeriod').textContent=hrPeriodText(res.period)+' • '+(res.access.group?'Tổ '+res.access.group:'Toàn lớp');
        hrEl('hrStatus').textContent=res.closedAt?'Tuần đã chốt • '+new Date(res.closedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'Đã tải dữ liệu';hrEl('hrStatsNote').textContent=(res.closedAt?(res.access.admin?'Số liệu cố định lúc chốt. ':'Thống kê hiện tại; báo cáo tuần đã khóa. '):'')+hrStatsNote;
        hrEl('hrStats').innerHTML=hrStatsLines(res.stats).map(([k,v])=>`<div class="border bg-slate-50 rounded-lg p-2"><div class="text-slate-500">${hrEscape(k)}</div><div class="font-extrabold text-sm text-slate-800">${hrEscape(v)}</div></div>`).join('');
        if (!res.access.activityOnly) renderHrTiming(res.timingStudents);
        renderHrPrevious(res);
        if(res.access.admin){hrEl('hrSupportPanel').classList.remove('hidden');window.renderHrSupport();}
        const own=res.reports.find(r=>r.author_id===res.author);const editable=!res.closedAt&&(!own||['draft','returned'].includes(own.status));
        hrEl('hrForm').classList.remove('hidden');hrEl('hrFormTitle').textContent=res.access.admin?'Nhận xét và kế hoạch của GVCN':'Báo cáo của tôi';
        hrEl('hrOwnStatus').textContent=own?hrLabels[own.status]:'Chưa nộp';hrEl('hrFeedback').textContent=own?.feedback||'';hrEl('hrFeedback').classList.toggle('hidden',!own?.feedback);
        Object.entries(hrFields).forEach(([key,id])=>{hrEl(id).value=own?.[key]||'';hrEl(id).readOnly=!editable;});hrEl('hrEditButtons').classList.toggle('hidden',!editable);hrEl('hrSubmit').textContent=res.access.admin?'Lưu nhận xét':'Nộp báo cáo';
        if(res.access.admin){
          hrEl('hrAdmin').classList.remove('hidden');renderHrClose(res);
          const byId=new Map(res.reports.map(r=>[r.author_id,r]));
          const n=res.expected.filter(u=>['submitted','approved'].includes(byId.get(u.id)?.status)).length;
          const approved=res.expected.filter(u=>byId.get(u.id)?.status==='approved').length;
          hrEl('hrProgress').textContent=`Đã nộp ${n}/${res.expected.length} • Đã duyệt ${approved}/${res.expected.length}`;
          const pending=res.expected.filter(u=>!['submitted','approved'].includes(byId.get(u.id)?.status));
          const cards=res.reports.filter(r=>r.status!=='draft'||r.author_id===res.author).map((r)=>{
            const index=res.reports.indexOf(r);
            const content=Object.keys(hrFields).map((key,i)=>`<div><b>${['Ưu điểm','Hạn chế','Kế hoạch','Kiến nghị'][i]}:</b> <span class="whitespace-pre-wrap">${hrEscape(r[key]||'—')}</span></div>`).join('');
            const saved=r.stats?.capturedAt?`<p class="text-slate-500">Khi nộp: ${hrEscape(r.stats.done)}/${hrEscape(r.stats.assigned)} lượt đã xong · ${hrEscape(r.stats.violations)} lượt vi phạm · ${hrEscape(r.stats.proofAttached)}/${hrEscape(r.stats.proofRequired)} có minh chứng.</p>`:'';
            return `<details class="border rounded-xl p-2.5 text-xs" ${r.status==='submitted'?'open':''}><summary class="cursor-pointer font-bold">${hrEscape(r.author_name)} · ${hrEscape(hrRole(r.author_role))} — ${hrEscape(hrLabels[r.status])}</summary><div class="space-y-1.5 mt-2">${content}${saved}${r.feedback?'<p class="text-amber-700 whitespace-pre-wrap">Phản hồi: '+hrEscape(r.feedback)+'</p>':''}${!res.closedAt&&['submitted','approved'].includes(r.status)?`<div class="flex justify-end gap-2"><button type="button" onclick="reviewHomeroom(${index},false)" class="px-3 py-1.5 rounded-lg bg-amber-100 font-bold">Trả lại</button>${r.status==='submitted'?`<button type="button" onclick="reviewHomeroom(${index},true)" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">Duyệt</button>`:''}</div>`:''}</div></details>`;
          }).join('');
          hrEl('hrReports').innerHTML=(pending.length?'<div class="text-xs bg-amber-50 rounded-lg p-2">Chưa nộp / cần bổ sung: '+pending.map(u=>hrEscape(u.name)+' ('+hrEscape(hrRole(u.role))+')').join('; ')+'</div>':'')+(cards||'<p class="text-xs text-slate-500">Chưa có báo cáo đã nộp.</p>');
        }
      } catch(e){if(seq===hrRequest&&token===getAuthToken())hrEl('hrStatus').textContent='Lỗi: '+e.message;}
    };
    window.saveHomeroom = async function(submit) {
      if(!hrData||hrBusy||hrData.closedAt)return;
      if(submit&&!confirm(hrData.access.admin?'Lưu chính thức nhận xét của GVCN?':'Nộp báo cáo để GVCN xem xét?'))return;
      const data=hrData, token=getAuthToken();const own=data.reports.find(r=>r.author_id===data.author);
      const input={kind:data.period.kind,start:data.period.start,version:own?.updated_at||'',submit};Object.entries(hrFields).forEach(([k,id])=>input[k]=hrEl(id).value);
      hrBusy=true;hrEl('hrStatus').textContent='Đang lưu...';
      try{const res=await actions.saveHomeroomReport(input,token);if(token!==getAuthToken())return;if(!res.success)throw Error(res.message);hrDirty=false;hrBusy=false;await window.loadHomeroom(true);}catch(e){if(token===getAuthToken())hrEl('hrStatus').textContent='Lỗi: '+e.message;}finally{if(token===getAuthToken())hrBusy=false;}
    };
    window.reviewHomeroom = async function(index,approve) {
      if(!hrData?.access.admin||hrBusy||hrData.closedAt||!hrConfirmDiscard())return;
      const r=hrData.reports[index];if(!r)return;const feedback=prompt(approve?'Nhận xét khi duyệt (không bắt buộc):':'Lý do trả lại báo cáo:',r.feedback||'');if(feedback===null)return;
      const token=getAuthToken();hrBusy=true;try{const res=await actions.reviewHomeroomReport(r.id,r.updated_at,approve,feedback,token);if(token!==getAuthToken())return;if(!res.success)throw Error(res.message);hrBusy=false;hrDirty=false;await window.loadHomeroom(true);}catch(e){if(token===getAuthToken())alert(e.message);}finally{if(token===getAuthToken())hrBusy=false;}
    };
    function renderHrClose(res){
      if(res.period.kind!=='week')return;
      hrEl('hrClosePanel').classList.remove('hidden');
      const closed=!!res.closedAt;
      hrEl('hrCloseState').textContent=closed?'Đã chốt – nội dung cố định':'Chưa chốt tuần';
      hrEl('hrCloseForm').classList.toggle('hidden',closed);
      hrEl('hrCloseForm').open=false;
      hrEl('hrMinutesExport').classList.toggle('hidden',!closed);
      hrEl('hrClosedSummary').classList.toggle('hidden',!closed);
      hrEl('hrClosedSummary').textContent=closed&&res.meeting?'Ngày sinh hoạt: '+hrDateText(res.meeting.date)+'\nKết luận: '+res.meeting.conclusion:'';
      hrEl('hrMeetingDate').value=hrToday();
      for(const id of ['Location','Chair','Secretary','Attendance','Conclusion'])hrEl('hrMeeting'+id).value='';
    }
    window.closeHrWeek=async function(){
      const r=hrData;
      if(!r?.access.admin||r.period.kind!=='week'||r.closedAt||hrBusy)return;
      if(hrDirty)return alert('Hãy lưu nhận xét của GVCN trước khi chốt.');
      const input={start:r.period.start,versions:Object.fromEntries(r.reports.filter(x=>x.status==='approved').map(x=>[x.id,x.updated_at]))};
      for(const k of ['date','location','chair','secretary','attendance','conclusion'])input[k]=hrEl('hrMeeting'+k[0].toUpperCase()+k.slice(1)).value;
      if(!input.date||!input.conclusion.trim())return alert('Nhập ngày sinh hoạt và kết luận.');
      const missing=r.expected.filter(x=>!r.reports.some(y=>y.author_id===x.id&&y.status==='approved')).length;
      const own=r.reports.find(x=>x.author_id===r.author);
      if(own&&own.status!=='approved')return alert('Nhận xét GVCN chưa được lưu chính thức. Hãy lưu nhận xét trước khi chốt.');
      if(!confirm('Xác nhận đã tổ chức sinh hoạt lớp và chốt tuần? '+missing+' báo cáo cán sự chưa được duyệt (không đưa vào biên bản). Sau khi chốt, không sửa báo cáo tuần được.'))return;
      const token=getAuthToken();hrBusy=true;
      try{const res=await actions.closeHomeroomWeek(input,token);if(token!==getAuthToken())return;if(!res.success)throw Error(res.message);hrBusy=false;hrDirty=false;await window.loadHomeroom(true);}catch(e){if(token===getAuthToken())alert(e.message);}finally{if(token===getAuthToken())hrBusy=false;}
    };
    window.exportHomeroomWord = function(minutes=false) {
      if(!hrData?.access.admin||hrBusy)return;
      const r=hrData;const approved=r.reports.filter(x=>x.status==='approved');
      if(minutes&&(!r.closedAt||!r.meeting))return alert('Hãy chốt tuần trước khi xuất biên bản.');
      if(!approved.length&&!minutes&&!r.closedAt)return alert('Chưa có báo cáo được duyệt.');
      const lines=[['BÁO CÁO '+(r.period.kind==='week'?'TUẦN':'THÁNG')+' – CÔNG TÁC CHỦ NHIỆM',true,true], [r.closedAt?String(r.classLabel||''):String(appData.appConfig?.headerSlogan||'').split(' - ')[0],true,true],[hrPeriodText(r.period),false,true],[r.closedAt?'I. THỐNG KÊ TẠI THỜI ĐIỂM CHỐT':'I. THỐNG KÊ TẠI THỜI ĐIỂM XUẤT',true],...hrStatsLines(r.stats).map(([k,v])=>[k+': '+v]),[hrStatsNote],['II. BÁO CÁO ĐÃ DUYỆT',true]];
      if(!minutes&&r.timingStudents?.length){const insertAt=lines.length-1;lines.splice(insertAt,0,['Tiến độ theo học sinh (đúng hạn / nộp trễ / quá hạn chưa xong / còn hạn / không rõ / không hạn)',true],...r.timingStudents.map(s=>[s.name+': '+[s.onTime,s.late,s.overdue,s.pending,s.unknown,s.noDeadline].join(' / ')]));}
      for(const item of approved){lines.push([item.author_name+' – '+hrRole(item.author_role),true]);for(const [i,k] of Object.keys(hrFields).entries()){lines.push([['Ưu điểm, kết quả','Hạn chế','Kế hoạch kỳ tiếp theo','Kiến nghị'][i]+':',true]);String(item[k]||'—').split('\n').forEach(t=>lines.push([t]));}if(item.feedback)lines.push(['Phản hồi GVCN: '+item.feedback]);if(!minutes&&item.stats?.capturedAt){lines.push(['Số liệu lưu lúc nộp báo cáo:',true],...hrStatsLines(item.stats).map(([k,v])=>[k+': '+v]));}}
      if(minutes){
        lines[0]=['BIÊN BẢN SINH HOẠT LỚP',true,true];
        const m=r.meeting;
        lines.splice(3,0,['Ngày sinh hoạt: '+hrDateText(m.date)],['Giờ, địa điểm: '+(m.location||'……………………')],['Chủ trì: '+(m.chair||'……………………')],['Thư ký: '+(m.secretary||'……………………')],['Thành phần: '+(m.attendance||'……………………')]);
        lines.push(['III. KẾT LUẬN VÀ KẾ HOẠCH ĐÃ THỐNG NHẤT',true],...m.conclusion.split('\n').map(t=>[t]),['IV. XÁC NHẬN',true],['Thư ký (ký, ghi rõ họ tên)                 Chủ trì / GVCN (ký, ghi rõ họ tên)',true,true]);
      } else {
        if(r.closedAt&&r.meeting)lines.push(['III. KẾT LUẬN VÀ KẾ HOẠCH ĐÃ THỐNG NHẤT',true],...r.meeting.conclusion.split('\n').map(t=>[t]));
        lines.push([r.closedAt?'IV. XÁC NHẬN':'III. XÁC NHẬN',true],['Giáo viên chủ nhiệm (ký, ghi rõ họ tên)',true,true]);
      }
      const xml=v=>hrEscape(String(v||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,''));
      const body=lines.map(([t,b,c])=>`<w:p><w:pPr>${c?'<w:jc w:val="center"/>':''}<w:spacing w:after="80"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="26"/>${b?'<w:b/>':''}</w:rPr><w:t xml:space="preserve">${xml(t)}</w:t></w:r></w:p>`).join('');
      const parts={'[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>','_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>','word/document.xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1417"/></w:sectPr></w:body></w:document>'};
      const enc=new TextEncoder(), chunks=[], central=[];let offset=0,centralSize=0;
      const crc=bytes=>{let x=0xffffffff;for(const b of bytes){x^=b;for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0);}return (x^0xffffffff)>>>0;};
      for(const [name,text] of Object.entries(parts)){const n=enc.encode(name),d=enc.encode(text),sum=crc(d);const l=new Uint8Array(30+n.length),lv=new DataView(l.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint32(14,sum,true);lv.setUint32(18,d.length,true);lv.setUint32(22,d.length,true);lv.setUint16(26,n.length,true);l.set(n,30);chunks.push(l,d);const c=new Uint8Array(46+n.length),cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,sum,true);cv.setUint32(20,d.length,true);cv.setUint32(24,d.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,offset,true);c.set(n,46);central.push(c);centralSize+=c.length;offset+=l.length+d.length;}
      const e=new Uint8Array(22),ev=new DataView(e.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,central.length,true);ev.setUint16(10,central.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
      const url=URL.createObjectURL(new Blob([...chunks,...central,e],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));const a=document.createElement('a');a.href=url;a.download=(minutes?'Bien_ban_sinh_hoat_lop_':'Bao_cao_chu_nhiem_')+r.period.kind+'_'+r.period.start+'.docx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
    };

   // 3. Khởi chạy siêu tốc: Nếu đã đăng nhập thì vào thẳng và hiện TKB ngay lập tức (không gọi các hàm thừa gây nghẽn cổ chai)
    let isRestored = false;
    try {
      const savedToken = localStorage.getItem('authToken');
      const savedUserStr = localStorage.getItem('savedUser');
      if (savedToken && savedUserStr) {
        const parsedUser = JSON.parse(savedUserStr);
        if (parsedUser && parsedUser.username) {
          isRestored = true;
          window.applyLoggedInState(parsedUser, savedToken);
        }
      }
    } catch (e) {}

    // Chỉ khi CHƯA đăng nhập (đang ở màn hình Login) mới cần tải ảnh nền Login
    if (!isRestored) {
      window.google.script.run.withSuccessHandler(cfg => {
        if (cfg) window.applyAppConfig(cfg);
      }).getPublicAppConfig();
    }
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: RAW_BODY_HTML }} />;
}
