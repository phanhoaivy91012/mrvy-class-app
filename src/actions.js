'use server';

import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder_key',
  { auth: { persistSession: false } }
);

const SECRET_KEY = process.env.SECRET_KEY || "MRVY_SECRET_2026_@!";
const HASH_SALT = process.env.HASH_SALT || "MRVY_SALT_2026_#$";
const GAS_DRIVE_WEBHOOK_URL = process.env.GAS_DRIVE_WEBHOOK_URL || "";

function hashPassword(pass) {
  if (!pass && pass !== 0) return '';
  return crypto.createHash('sha256').update(String(pass).trim() + HASH_SALT, 'utf8').digest('hex');
}

function generateSecureToken(username, role) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString('base64');
  const payload = Buffer.from(JSON.stringify({ usr: username, role: role, exp: Date.now() + 315360000000 })).toString('base64');
  const signature = crypto.createHmac('sha256', SECRET_KEY).update(header + "." + payload).digest('base64');
  return `${header}.${payload}.${signature}`;
}

function verifyAuthToken(token) {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const sig = crypto.createHmac('sha256', SECRET_KEY).update(parts[0] + "." + parts[1]).digest('base64');
  if (sig !== parts[2]) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
    return String(payload.role).toLowerCase();
  } catch (e) {
    return false;
  }
}

function tokenUsername(token) {
  if (!verifyAuthToken(token)) throw new Error('Phiên đăng nhập không hợp lệ.');
  const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString('utf8'));
  if (!payload.usr || !Number.isFinite(payload.exp) || payload.exp <= Date.now()) throw new Error('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
  return String(payload.usr).trim().toLowerCase();
}

function groupNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 12) throw new Error('Số tổ phải từ 1 đến 12.');
  return n;
}

async function currentActor(token) {
  const username = tokenUsername(token);
  const { data, error } = await supabase.from('users').select('username,ho_ten,role,to_so,is_to_truong').ilike('username', username.replace(/[%_\\]/g, '\\$&')).maybeSingle();
  if (error) throw error;
  if (!data || String(data.username).trim().toLowerCase() !== username) throw new Error('Không tìm thấy tài khoản.');
  return data;
}

function isDisciplineRole(role) {
  const r = String(role || '').trim().toLowerCase();
  return r === 'admin' || r === 'lopphokyluat' || r.includes('kỷ luật') || r.includes('trật tự') || r.includes('ky luat') || r.includes('trat tu');
}

function enforceRole(token, group) {
  const role = verifyAuthToken(token);
  if (!role) throw new Error('CẢNH BÁO BẢO MẬT: Phiên đăng nhập không hợp lệ hoặc đã hết hạn!');
  if (role === 'admin' || group === 'ANY') return true;
  if (group === 'ADMIN') throw new Error('Từ chối: Yêu cầu quyền Admin!');
  if (group === 'HOC_TAP' && role !== 'lopphohoctap' && !role.includes('học tập') && !role.includes('hoc tap')) throw new Error('Từ chối: Yêu cầu quyền Lớp phó học tập!');
  if (group === 'KY_LUAT' && role !== 'lopphokyluat' && !role.includes('kỷ luật') && !role.includes('trật tự')) throw new Error('Từ chối: Yêu cầu quyền Lớp phó kỷ luật!');
  if (group === 'THU_QUY' && role !== 'thuquy' && !role.includes('thủ quỹ') && !role.includes('thu quy')) throw new Error('Từ chối: Yêu cầu quyền Thủ quỹ!');
  if (group === 'MANAGER' && role !== 'loptruong' && !role.includes('lớp trưởng') && role !== 'bithu' && !role.includes('bí thư')) throw new Error('Từ chối: Yêu cầu quyền Lớp trưởng/Bí thư!');
  return true;
}

function getVNDateString() {
  const now = new Date(new Date().getTime() + 7 * 3600 * 1000);
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = now.getUTCFullYear();
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const min = String(now.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export async function getPublicAppConfig() {
  const defaultCfg = { logoUrl: '', loginBgUrl: '', brandTitle: 'MR Vy', brandSub: 'Hệ thống quản lý', headerSlogan: '10A14 - Đoàn Kết - Học Tốt' };
  try {
    const { data } = await supabase.from('app_config').select('*');
    if (data) data.forEach(r => { if (r.key && r.key !== VP_PRESET_CONFIG_KEY) defaultCfg[r.key] = r.value || ''; });
  } catch (e) {}
  return defaultCfg;
}

export async function loginUser(username, password) {
  try {
    const u = String(username || '').trim().toLowerCase();
    const p = String(password || '').trim();

    const { data: attempt } = await supabase.from('login_attempts').select('*').eq('username', u).maybeSingle();
    if (attempt && attempt.locked_until && new Date(attempt.locked_until) > new Date()) {
      return { success: false, message: "Tài khoản bị khóa 5 phút do nhập sai quá 5 lần!" };
    }

    const { data: users } = await supabase.from('users').select('*');
    const userRow = (users || []).find(row => String(row.username).trim().toLowerCase() === u);
    const currentFail = (attempt && attempt.locked_until && new Date(attempt.locked_until) <= new Date()) ? 0 : (attempt?.fail_count || 0);

    if (!userRow) {
      const nextFail = currentFail + 1;
      await supabase.from('login_attempts').upsert({
        username: u, fail_count: nextFail,
        locked_until: nextFail >= 5 ? new Date(Date.now() + 300000).toISOString() : null
      });
      return { success: false, message: 'Tên đăng nhập không tồn tại!' };
    }

    const inputHash = hashPassword(p);
    const storedPass = String(userRow.password || '').trim();

    if (storedPass === inputHash || storedPass === p) {
      await supabase.from('login_attempts').delete().eq('username', u);
      if (storedPass !== inputHash) {
        await supabase.from('users').update({ password: inputHash }).eq('username', userRow.username);
      }
      const role = String(userRow.role || 'STUDENT').trim();
      const token = generateSecureToken(u, role);
      return {
        success: true, token,
        user: { username: String(userRow.username).trim(), hoTen: String(userRow.ho_ten || '').trim(), role }
      };
    } else {
      const nextFail = currentFail + 1;
      await supabase.from('login_attempts').upsert({
        username: u, fail_count: nextFail,
        locked_until: nextFail >= 5 ? new Date(Date.now() + 300000).toISOString() : null
      });
      return { success: false, message: `Sai mật khẩu! (Sai ${nextFail}/5 lần)` };
    }
  } catch (err) {
    return { success: false, message: 'Lỗi: ' + err.message };
  }
}

export async function changeUserPassword(username, oldPass, newPass, authToken) {
  try {
    enforceRole(authToken, 'ANY');
    if (!newPass) return { success: false, message: 'Mật khẩu mới không hợp lệ!' };
    const { data: users } = await supabase.from('users').select('*');
    const userRow = (users || []).find(r => String(r.username).trim().toLowerCase() === String(username).trim().toLowerCase());
    if (!userRow) return { success: false, message: 'Không tìm thấy tài khoản!' };

    const inputOldHash = hashPassword(oldPass);
    if (userRow.password !== inputOldHash && userRow.password !== String(oldPass).trim()) {
      return { success: false, message: 'Mật khẩu hiện tại không chính xác!' };
    }
    await supabase.from('users').update({ password: hashPassword(newPass) }).eq('username', userRow.username);
    return { success: true, message: 'Đổi mật khẩu thành công!' };
  } catch (err) {
    return { success: false, message: 'Lỗi: ' + err.message };
  }
}

export async function getInitialData(authToken) {
  const role = verifyAuthToken(authToken);
  const appConfig = await getPublicAppConfig();
  if (!role) {
    return {
      students: [], tasks: [], bonusPoints: [], violations: [], funds: [],
      tkbData: { grid: [], notes: { truong: [], nha: [] }, effectiveDate: '' }, appConfig, adminEmail: ''
    };
  }

  const isAdminUser = (role === 'admin');
  const [uRes, tRes, bRes, vRes, fRes, tkbRes] = await Promise.all([
    supabase.from('users').select('*').order('stt', { ascending: true }),
    supabase.from('cong_viec').select('*').order('created_at', { ascending: false }),
    supabase.from('diem_cong').select('*').order('created_at', { ascending: false }),
    supabase.from('vi_pham').select('*').order('created_at', { ascending: false }),
    supabase.from('quy_lop').select('*').order('created_at', { ascending: false }),
    supabase.from('tkb').select('*')
  ]);

  const adminRow = (uRes.data || []).find(u => String(u.role || '').toLowerCase() === 'admin');
  const adminEmail = isAdminUser ? (adminRow?.email || process.env.GMAIL_USER || '') : '';

  const students = (uRes.data || [])
    .filter(u => u.username && String(u.role || '').toLowerCase() !== 'admin')
    .map(u => ({
      maHS: u.username,
      password: isAdminUser ? '••••••' : '',
      hoTen: u.ho_ten || '',
      role: u.role || 'STUDENT',
      toSo: u.to_so ?? null,
      isToTruong: u.is_to_truong === true,
      gioiTinh: u.gioi_tinh || '',
      ngaySinh: isAdminUser ? (u.ngay_sinh || '') : '',
      soHS: isAdminUser ? (u.so_hs || '') : '',
      soPH: isAdminUser ? (u.so_ph || '') : '',
      email: isAdminUser ? (u.email || '') : ''
    }));

  const tasks = (tRes.data || []).map(t => {
    let taskMonth = 'all';
    if (t.ngay_tao) {
      const parts = String(t.ngay_tao).split('/');
      if (parts.length >= 2) taskMonth = String(parseInt(parts[1]));
    }
    const rawList = Array.isArray(t.danh_sach_hs) ? t.danh_sach_hs : [];
    const firstAssignee = rawList[0] || {};
    return {
      id: t.id, tieuDe: t.tieu_de, noiDung: t.noi_dung, link: t.link_dinh_kem,
      file: t.file_dinh_kem, nguoiGiao: t.nguoi_giao, hanChot: t.han_chot,
      requireProof: !!firstAssignee.reqProof,
      proofCode: firstAssignee.proofCode || '',
      assignees: rawList,
      ngayTao: t.ngay_tao, thang: taskMonth
    };
  });

  const bonusPoints = (bRes.data || []).map(b => ({
    id: b.id, maHS: b.ma_hs, hoTen: b.ho_ten, monHoc: b.mon_hoc,
    diem: parseFloat(b.diem) || 0, soCong: b.so_cong || '', quyUoc: b.quy_uoc || '',
    lyDo: b.ly_do || '', ngay: b.ngay_tao || '', nguoiNhap: b.nguoi_nhap || ''
  }));

  const violations = (vRes.data || []).map(v => ({
    id: v.id, maHS: v.ma_hs, hoTen: v.ho_ten, loai: v.loai || 'TRU',
    danhMuc: v.danh_muc || '', diem: parseFloat(v.diem) || 0,
    chiTiet: v.chi_tiet || '', ngay: v.ngay_tao || '', nguoiNhap: v.nguoi_nhap || ''
  }));

  const funds = (fRes.data || []).map(f => ({
    id: f.id, loai: ['THU', 'CHI', 'THUONG'].includes(f.loai) ? f.loai : 'THU',
    tenKhoanThu: f.ten_khoan, soTien: parseFloat(f.so_tien) || 0,
    hanDong: f.han_dong || 'Không có',
    daDong: f.danh_sach_da_dong ? String(f.danh_sach_da_dong).split(',').map(x => x.trim()).filter(Boolean) : [],
    ngayTao: f.ngay_tao || '', nguoiNhap: f.nguoi_nhap || ''
  }));

  let tkbData = { grid: [], notes: { truong: [], nha: [] }, effectiveDate: '' };
  (tkbRes.data || []).forEach(r => {
    if (r.key === 'TKB_GRID') tkbData.grid = r.data_json || [];
    if (r.key === 'NOTES_DATA') tkbData.notes = r.data_json || { truong: [], nha: [] };
    if (r.key === 'TKB_EFFECTIVE_DATE') tkbData.effectiveDate = typeof r.data_json?.date === 'string' ? r.data_json.date : '';
  });

  let viewer = null;
  try {
    const username = tokenUsername(authToken);
    const row = (uRes.data || []).find(u => String(u.username).trim().toLowerCase() === username);
    if (row) viewer = { username: row.username, role: row.role, toSo: row.to_so ?? null, isToTruong: row.is_to_truong === true };
  } catch (e) {}
  const vpPresets = await getVpPresetsConfig();
  return { students, tasks, bonusPoints, violations, funds, tkbData, appConfig, adminEmail, viewer, seatingPlan: viewer && !tkbRes.error && !uRes.error ? ((tkbRes.data || []).find(r => r.key === 'CLASS_SEATING_PLAN')?.data_json || null) : undefined, vpPresets };
}

export async function updateStudentAccount(studentObj, authToken) {
  try {
    enforceRole(authToken, 'ADMIN');
    const updatePayload = {
      ho_ten: String(studentObj.hoTen || ''),
      role: String(studentObj.role || 'STUDENT'),
      gioi_tinh: String(studentObj.gioiTinh || ''),
      ngay_sinh: String(studentObj.ngaySinh || ''),
      so_hs: String(studentObj.soHS || ''),
      so_ph: String(studentObj.soPH || ''),
      email: String(studentObj.email || '').trim()
    };
    if (studentObj.password && studentObj.password !== '••••••') {
      updatePayload.password = hashPassword(studentObj.password);
    }
    if (Object.prototype.hasOwnProperty.call(studentObj, 'toSo')) {
      const actor = await currentActor(authToken);
      if (String(actor.role).toLowerCase() !== 'admin') throw new Error('Yêu cầu quyền Admin.');
      updatePayload.to_so = groupNumber(studentObj.toSo);
      updatePayload.is_to_truong = studentObj.isToTruong === true;
      if (updatePayload.is_to_truong && !updatePayload.to_so) throw new Error('Hãy chọn tổ trước khi bổ nhiệm tổ trưởng.');
      if (String(updatePayload.role).toLowerCase() === 'admin') throw new Error('Không thể bổ nhiệm Admin tại đây.');
    }
    const { data: updated, error } = await supabase.from('users').update(updatePayload).eq('username', String(studentObj.maHS).trim()).not('role', 'ilike', 'admin').select('username');
    if (!error && !updated?.length) return { success: false, message: 'Không tìm thấy học sinh.' };
    if (error) return { success: false, message: error.code === '23505' && updatePayload.is_to_truong ? 'Tổ này đã có tổ trưởng. Hãy bỏ chức vụ tổ trưởng cũ trước.' : error.message };
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function assignStudentGroups(studentIds, toSo, authToken) {
  try {
    const actor = await currentActor(authToken);
    if (String(actor.role).toLowerCase() !== 'admin') throw new Error('Yêu cầu quyền Admin.');
    const group = groupNumber(toSo);
    if (!Array.isArray(studentIds) || !studentIds.length || studentIds.length > 200) throw new Error('Danh sách học sinh không hợp lệ.');
    const ids = [...new Set(studentIds.map(s => String(s).trim()))];
    const { data: selected, error: readError } = await supabase.from('users').select('username,role,is_to_truong').in('username', ids);
    if (readError) throw readError;
    if (selected.length !== ids.length || selected.some(s => String(s.role).toLowerCase() === 'admin')) throw new Error('Danh sách có tài khoản không hợp lệ.');
    if (selected.some(s => s.is_to_truong)) throw new Error('Hãy bỏ chức danh tổ trưởng trước khi phân tổ lại cho các tổ trưởng.');
    const { data, error } = await supabase.from('users').update({ to_so: group }).in('username', ids).eq('is_to_truong', false).not('role', 'ilike', 'admin').select('username');
    if (error) throw error;
    if (data.length !== ids.length) return { success: false, message: 'Có thay đổi đồng thời. Hãy tải lại danh sách để kiểm tra.' };
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function saveAppConfig(configObj, authToken) {
  try {
    enforceRole(authToken, 'ADMIN');
    await supabase.from('app_config').upsert([
      { key: 'logoUrl', value: configObj.logoUrl || '' },
      { key: 'loginBgUrl', value: configObj.loginBgUrl || '' },
      { key: 'brandTitle', value: configObj.brandTitle || 'MR Vy' },
      { key: 'brandSub', value: configObj.brandSub || 'Hệ thống quản lý' },
      { key: 'headerSlogan', value: configObj.headerSlogan || '10A14 - Đoàn Kết - Học Tốt' }
    ]);
    if (configObj.adminEmail !== undefined) {
      await supabase.from('users').update({ email: String(configObj.adminEmail).trim() }).ilike('role', 'admin');
    }
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function saveTKBPackage(gridData, notesData, authToken, effectiveDate) {
  try {
    enforceRole(authToken, 'HOC_TAP');
    // Kiểm tra ở server để không ghi đè TKB bằng mảng AI sai cấu trúc.
    const checked = Array.isArray(gridData) && gridData.length === 0
      ? { valid: true, grid: [] } : validateTKBGrid(gridData);
    if (!checked.valid) return { success: false, message: checked.error };
    if (!notesData || typeof notesData !== 'object' || Array.isArray(notesData) ||
        !Array.isArray(notesData.truong) || !Array.isArray(notesData.nha)) {
      return { success: false, message: 'Ghi chú TKB không hợp lệ.' };
    }
    const rowsToSave = [
      { key: 'TKB_GRID', data_json: checked.grid },
      { key: 'NOTES_DATA', data_json: notesData }
    ];
    if (effectiveDate !== undefined) {
      if (typeof effectiveDate !== 'string') return { success: false, message: 'Ngày hiệu lực phải là chuỗi ISO yyyy-mm-dd.' };
      if (effectiveDate) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) return { success: false, message: 'Ngày hiệu lực không đúng định dạng.' };
        const parsed = new Date(effectiveDate + 'T00:00:00Z');
        if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== effectiveDate) {
          return { success: false, message: 'Ngày hiệu lực không hợp lệ.' };
        }
      }
      rowsToSave.push({ key: 'TKB_EFFECTIVE_DATE', data_json: { date: effectiveDate } });
    }
    const { error } = await supabase.from('tkb').upsert(rowsToSave, { onConflict: 'key' });
    if (error) throw error;
    return { success: true };
  } catch (err) { return { success: false, message: err.message }; }
}

export async function saveClassSeatingPlan(plan, expectedRevision, authToken) {
  try {
    const actor = await currentActor(authToken);
    const role = String(actor.role || '').trim().toLowerCase();
    if (!(role === 'admin' || role === 'loptruong' || role.includes('lớp trưởng') || role.includes('lop truong'))) throw new Error('Chỉ GVCN và lớp trưởng được lưu sơ đồ.');
    const { cols, rows, seats } = plan || {};
    if (!Number.isInteger(cols) || cols < 1 || cols > 10 || !Number.isInteger(rows) || rows < 1 || rows > 15 || !Array.isArray(seats) || seats.length !== cols * rows) throw new Error('Kích thước sơ đồ không hợp lệ.');
    const { data: users, error: userError } = await supabase.from('users').select('username,role');
    if (userError) throw userError;
    const allowed = new Set((users || []).filter(u => String(u.role || '').toLowerCase() !== 'admin').map(u => String(u.username)));
    const used = new Set();
    const clean = seats.map(seat => {
      if (!seat || typeof seat.maHS !== 'string' || typeof seat.isPinned !== 'boolean') throw new Error('Dữ liệu chỗ ngồi không hợp lệ.');
      const id = seat.maHS;
      if (id && (!allowed.has(id) || used.has(id))) throw new Error('Sơ đồ có học sinh không hợp lệ hoặc bị trùng. Vui lòng tải lại danh sách.');
      if (id) used.add(id);
      return { maHS: id, isPinned: !!id && seat.isPinned };
    });
    const data_json = { cols, rows, seats: clean, revision: crypto.randomUUID(), updatedAt: new Date().toISOString(), updatedBy: String(actor.ho_ten || actor.username) };
    if (expectedRevision === null) {
      const { error } = await supabase.from('tkb').insert({ key: 'CLASS_SEATING_PLAN', data_json });
      if (error && error.code === '23505') throw new Error('Sơ đồ đã được lưu ở thiết bị khác. Hãy khôi phục bản đã lưu và tải lại trước khi chỉnh sửa.');
      if (error) throw error;
    } else {
      if (typeof expectedRevision !== 'string' || !expectedRevision) throw new Error('Phiên bản sơ đồ không hợp lệ.');
      const { data, error } = await supabase.from('tkb').update({ data_json }).eq('key', 'CLASS_SEATING_PLAN').eq('data_json->>revision', expectedRevision).select('key').maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Sơ đồ đã thay đổi ở thiết bị khác. Hãy khôi phục bản đã lưu và tải lại trước khi chỉnh sửa.');
    }
    return { success: true, plan: data_json };
  } catch (error) { return { success: false, message: error.message }; }
}

export async function createTaskWithFile(formObj, fileData, authToken) {
  try {
    enforceRole(authToken, 'MANAGER');
    let fileUrl = '';
    if (fileData && fileData.base64 && GAS_DRIVE_WEBHOOK_URL) {
      const driveRes = await fetch(GAS_DRIVE_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          secret: SECRET_KEY,
          fileName: fileData.fileName,
          mimeType: fileData.mimeType,
          base64: fileData.base64
        })
      });
      const driveJson = await driveRes.json();
      if (driveJson && driveJson.success) {
        fileUrl = driveJson.fileUrl;
      } else {
        throw new Error(driveJson?.message || 'Lỗi tải file lên Google Drive');
      }
    }

   const reqProof = !!formObj.requireProof;
    const pCode = String(formObj.proofCode || '').trim();
    const assigneesWithMeta = (formObj.assignees || []).map(a => ({
      ...a,
      reqProof,
      proofCode: pCode,
      done: false,
      proofUrl: '',
      completedAt: null
    }));

    await supabase.from('cong_viec').insert({
      id: 'CV_' + Date.now(),
      tieu_de: formObj.tieuDe,
      noi_dung: formObj.noiDung,
      link_dinh_kem: formObj.link || '',
      file_dinh_kem: fileUrl,
      nguoi_giao: formObj.nguoiGiao,
      han_chot: formObj.hanChot || 'Không thời hạn',
      danh_sach_hs: assigneesWithMeta,
      ngay_tao: getVNDateString()
    });

    let emailSentCount = 0;
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;

    if (gmailUser && gmailPass && formObj.assignees && formObj.assignees.length > 0) {
      const { data: allUsers } = await supabase.from('users').select('username, role, email');
      const totalClassStudents = (allUsers || []).filter(u => String(u.role || '').toLowerCase() !== 'admin').length;

      const assignedIds = formObj.assignees.map(a => String(a.maHS).trim().toLowerCase());
      const recipientEmails = (allUsers || [])
        .filter(u => assignedIds.includes(String(u.username).trim().toLowerCase()) && u.email && String(u.email).includes('@'))
        .map(u => String(u.email).trim());

      const adminRow = (allUsers || []).find(u => String(u.role || '').toLowerCase() === 'admin');
      const teacherEmail = (adminRow?.email && adminRow.email.includes('@')) ? adminRow.email.trim() : gmailUser;

      const isWholeClass = formObj.assignees.length >= totalClassStudents && totalClassStudents > 0;
      const scopeLabel = isWholeClass
        ? `Thông báo chung cho cả lớp (${formObj.assignees.length} học sinh)`
        : `Nhiệm vụ giao riêng (${formObj.assignees.length} học sinh được chọn)`;

      if (recipientEmails.length > 0) {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: gmailUser, pass: gmailPass }
        });

        const htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 16px; overflow: hidden;">
            <div style="background-color: #0a192f; color: #ffffff; padding: 18px 24px;">
              <h2 style="margin: 0; font-size: 18px; color: #34d399;">🔔 THÔNG BÁO NHIỆM VỤ MỚI</h2>
              <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">${scopeLabel}</p>
            </div>
            <div style="padding: 20px 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0;">Chào em, hệ thống quản lý lớp học vừa có thông báo công việc mới dành cho em:</p>
              <div style="background-color: #f8fafc; border-left: 4px solid #059669; padding: 14px 16px; margin: 16px 0; border-radius: 6px;">
                <div style="font-weight: bold; font-size: 16px; color: #0f172a; margin-bottom: 8px;">📌 ${formObj.tieuDe}</div>
                <div style="white-space: pre-line; color: #334155; margin-bottom: 10px;">${formObj.noiDung || 'Không có mô tả chi tiết.'}</div>
                <div style="font-size: 12px; color: #dc2626; font-weight: bold;">⏰ Hạn chót: ${formObj.hanChot || 'Không thời hạn'}</div>
                <div style="font-size: 12px; color: #475569; margin-top: 4px;">👤 Người đăng: <b>${formObj.nguoiGiao}</b></div>
              </div>
              ${formObj.link ? `<p>🔗 <b>Link đính kèm:</b> <a href="${formObj.link}" target="_blank">${formObj.link}</a></p>` : ''}
              ${fileUrl ? `<p>📎 <b>File đính kèm:</b> <a href="${fileUrl}" target="_blank">Nhấn vào đây để mở file trên Google Drive</a></p>` : ''}
              <p style="margin-top: 20px;">Vui lòng đăng nhập vào hệ thống lớp học để xem và bấm <b>"Xác nhận xong"</b> khi hoàn thành:</p>
              <p style="margin-top: 12px;">
                <a href="https://mrvy-class.vercel.app" style="display: inline-block; background-color: #059669; color: #ffffff; text-decoration: none; font-weight: bold; padding: 10px 22px; border-radius: 10px;">
                  Mở Hệ Thống Lớp Học
                </a>
              </p>
            </div>
          </div>
        `;

        const mailOptions = {
          from: `"MR Vy - Quản Lý Lớp" <${gmailUser}>`,
          to: recipientEmails.length === 1 ? recipientEmails[0] : teacherEmail,
          bcc: recipientEmails.length === 1 ? [teacherEmail] : recipientEmails,
          subject: `[Thông báo lớp] ${formObj.tieuDe}`,
          html: htmlContent
        };

        await transporter.sendMail(mailOptions);
        emailSentCount = recipientEmails.length;
      }
    }

    return { success: true, emailSentCount };
  } catch (err) { return { success: false, message: err.message }; }
}

export async function toggleTaskStatus(taskId, username, isDone, authToken, proofFileData = null) {
  try {
    const actor = tokenUsername(authToken);
    if (actor !== String(username || '').trim().toLowerCase() || typeof isDone !== 'boolean') throw new Error('Chỉ được xác nhận nhiệm vụ của chính mình.');
    const { data: task, error: readError } = await supabase.from('cong_viec').select('danh_sach_hs').eq('id', String(taskId)).single();
    if (readError) throw readError;
    if (!task) return { success: false, message: 'Không tìm thấy ID công việc' };

    const rawList = task.danh_sach_hs || [];
    const own = rawList.find(a => String(a.maHS).trim().toLowerCase() === actor);
    if (!own) throw new Error('Nhiệm vụ không được giao cho tài khoản này.');
    if (own.done === isDone) return { success: true };
    const reqProof = !!(rawList[0] && rawList[0].reqProof);
    const proofCode = (rawList[0] && rawList[0].proofCode) ? String(rawList[0].proofCode).trim() : 'MC';

    let uploadedProofUrl = '';

    if (isDone && reqProof) {
      if (!proofFileData || !proofFileData.base64) {
        return { success: false, message: 'Công việc này bắt buộc phải đính kèm file minh chứng!' };
      }
      if (!GAS_DRIVE_WEBHOOK_URL) {
        return { success: false, message: 'Chưa cấu hình GAS_DRIVE_WEBHOOK_URL để lưu file minh chứng!' };
      }

      // Lấy đuôi file gốc (.jpg, .png, .pdf, .docx...)
      const origName = String(proofFileData.fileName || '');
      const ext = origName.includes('.') ? origName.substring(origName.lastIndexOf('.')) : '';
      // Tự động đặt tên file: [Mã minh chứng] - [Mã HS 6 số].[đuôi file]
      const autoFileName = `${proofCode} - ${String(username).trim()}${ext}`;

      const driveRes = await fetch(GAS_DRIVE_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          secret: SECRET_KEY,
          fileName: autoFileName,
          mimeType: proofFileData.mimeType,
          base64: proofFileData.base64
        })
      });
      const driveJson = await driveRes.json();
      if (driveJson && driveJson.success) {
        uploadedProofUrl = driveJson.fileUrl;
      } else {
        return { success: false, message: driveJson?.message || 'Lỗi tải minh chứng lên Google Drive!' };
      }
    }

    const completedAt = isDone ? new Date().toISOString() : null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const { data: latest, error: latestError } = await supabase.from('cong_viec').select('danh_sach_hs').eq('id', String(taskId)).single();
      if (latestError) throw latestError;
      const list = latest?.danh_sach_hs || [];
      const item = list.find(a => String(a.maHS).trim().toLowerCase() === actor);
      if (!item) throw new Error('Nhiệm vụ không còn được giao cho tài khoản này.');
      if (item.done === isDone) return { success: true };
      if (isDone && (list[0]?.reqProof || item.reqProof) && !uploadedProofUrl) throw new Error('Nhiệm vụ yêu cầu minh chứng. Vui lòng tải lại và nộp file.');
      const next = list.map(a => String(a.maHS).trim().toLowerCase() === actor ? {
        ...a, done: isDone, completedAt, proofUrl: isDone ? (uploadedProofUrl || a.proofUrl || '') : ''
      } : a);
      const { data: changed, error } = await supabase.from('cong_viec').update({ danh_sach_hs: next }).eq('id', String(taskId)).eq('danh_sach_hs', JSON.stringify(list)).select('id');
      if (error) throw error;
      if (changed?.length) return { success: true };
    }
    throw new Error('Có nhiều học sinh đang cập nhật. Vui lòng thử lại.');
  } catch (err) { return { success: false, message: err.message }; }
}

export async function updateTaskDetails(taskObj, authToken) {
  try {
    enforceRole(authToken, 'MANAGER');
    const reqProof = !!taskObj.requireProof;
    const pCode = String(taskObj.proofCode || '').trim();
    for (let attempt = 0; attempt < 8; attempt++) {
      const { data: task, error: readError } = await supabase.from('cong_viec').select('danh_sach_hs').eq('id', String(taskObj.id)).single();
      if (readError) throw readError;
      const previous = task?.danh_sach_hs || [];
      const old = new Map(previous.map(a => [String(a.maHS).trim().toLowerCase(), a]));
      const assigneesWithMeta = (taskObj.assignees || []).map(a => {
        const saved = old.get(String(a.maHS).trim().toLowerCase());
        return { ...a, ...saved, maHS: a.maHS, hoTen: a.hoTen, reqProof, proofCode: pCode,
          done: saved?.done === true, proofUrl: saved?.proofUrl || '', completedAt: saved?.completedAt || null };
      });
      const { data: changed, error } = await supabase.from('cong_viec').update({
        tieu_de: taskObj.tieuDe, noi_dung: taskObj.noiDung, link_dinh_kem: taskObj.link || '',
        han_chot: taskObj.hanChot || 'Không thời hạn', danh_sach_hs: assigneesWithMeta
      }).eq('id', String(taskObj.id)).eq('danh_sach_hs', JSON.stringify(previous)).select('id');
      if (error) throw error;
      if (changed?.length) return { success: true };
    }
    throw new Error('Nhiệm vụ đang được cập nhật. Vui lòng thử lại.');
  } catch (err) { return { success: false, message: err.message }; }
}

export async function deleteTask(taskId, authToken) {
  try {
    enforceRole(authToken, 'ADMIN');
    await supabase.from('cong_viec').delete().eq('id', String(taskId));
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function penalizeUnfinishedTaskStudents(taskId, authToken) {
  try {
    enforceRole(authToken, 'ADMIN');
    const { data: task } = await supabase.from('cong_viec').select('*').eq('id', String(taskId)).single();
    if (!task) return { success: false, message: 'Không tìm thấy nhiệm vụ!' };
    const uncompleted = (task.danh_sach_hs || []).filter(a => !a.done);
    if (uncompleted.length === 0) return { success: false, message: 'Tất cả học sinh đều đã hoàn thành nhiệm vụ này!' };

    const now = Date.now();
    const dateStr = getVNDateString();
    const currentMonth = new Date().getMonth() + 1;
    const rows = uncompleted.map((st, idx) => ({
      id: 'VP_' + (now + idx),
      ma_hs: st.maHS, ho_ten: st.hoTen, loai: 'TRU',
      danh_muc: 'Không hoàn thành NV', diem: -1,
      chi_tiet: 'Chưa xong: ' + task.tieu_de,
      ngay_tao: dateStr, nguoi_nhap: 'Hệ thống (Phạt theo nhiệm vụ)'
    }));
    await supabase.from('vi_pham').insert(rows);
    return { success: true, count: uncompleted.length, month: currentMonth };
  } catch (e) { return { success: false, message: e.message }; }
}

const VP_PRESET_CONFIG_KEY = 'VP_PRESETS_SAO_DO_2026';
const VP_TYPES = ['TRU', 'CONG'];
const VP_OTHER = { name: 'Khác... (Tự nhập điểm & ghi chú)', score: 0 };
const DEFAULT_GROUP_PRESETS = {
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

function vpPresetKey(name) {
  return String(name || '').trim().normalize('NFC').replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

function cleanVpPresetConfig(input) {
  const result = { TRU: [], CONG: [] };
  for (const type of VP_TYPES) {
    if (!Array.isArray(input?.[type]) || input[type].length > 500) throw new Error('Danh mục không hợp lệ.');
    const seen = new Set();
    for (const row of input[type]) {
      const name = String(row?.name || '').trim();
      if (name.startsWith('Khác...')) continue;
      const key = vpPresetKey(name);
      const score = Number(row?.score);
      if (!name || name.length > 300 || row?.score === '' || row?.score == null || !Number.isFinite(score) || (type === 'TRU' ? score > 0 : score < 0)) throw new Error('Tên hoặc số điểm danh mục không hợp lệ.');
      if (seen.has(key)) throw new Error('Danh mục bị trùng: ' + name);
      seen.add(key);
      result[type].push({ name, score });
    }
    result[type].push({ ...VP_OTHER });
  }
  return result;
}

function initialVpPresetConfig(rows) {
  const result = { TRU: [], CONG: [] };
  for (const type of VP_TYPES) {
    const seen = new Set();
    for (const row of [...DEFAULT_GROUP_PRESETS[type], ...(rows || []).filter(r => r.loai === type).map(r => ({ name: r.ten_muc, score: r.diem }))]) {
      const name = String(row.name || '').trim();
      if (!name || name.startsWith('Khác...') || name.length > 300) continue;
      const key = vpPresetKey(name);
      const score = Number(row.score);
      if (seen.has(key) || row.score === '' || row.score == null || !Number.isFinite(score) || (type === 'TRU' ? score > 0 : score < 0)) continue;
      seen.add(key);
      result[type].push({ name, score });
    }
    result[type].push({ ...VP_OTHER });
  }
  return result;
}

export async function getVpPresetsConfig() {
  try {
    const { data: saved, error: savedError } = await supabase.from('app_config').select('value').eq('key', VP_PRESET_CONFIG_KEY).maybeSingle();
    if (savedError) throw savedError;
    if (saved) return cleanVpPresetConfig(JSON.parse(saved.value));
    const { data, error } = await supabase.from('vp_presets').select('loai,ten_muc,diem').order('id', { ascending: true });
    if (error) throw error;
    return initialVpPresetConfig(data);
  } catch (e) { return null; }
}

export async function saveVpPresetsConfig(presetsObj, authToken) {
  try {
    const actor = await currentActor(authToken);
    if (!isDisciplineRole(actor.role)) throw new Error('Không có quyền quản lý danh mục.');
    const clean = cleanVpPresetConfig(presetsObj);
    const { error } = await supabase.from('app_config').upsert({ key: VP_PRESET_CONFIG_KEY, value: JSON.stringify(clean) }, { onConflict: 'key' });
    if (error) throw error;
    return { success: true, presets: clean };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function addBatchViolations(batchObj, authToken) {
  try {
    const actor = await currentActor(authToken);
    const fullAccess = isDisciplineRole(actor.role);
    if (!fullAccess && !(actor.is_to_truong === true && actor.to_so)) throw new Error('Không có quyền ghi nhận nề nếp.');
    if (!Array.isArray(batchObj?.students) || !batchObj.students.length || batchObj.students.length > 200) throw new Error('Danh sách học sinh không hợp lệ.');
    const ids = [...new Set(batchObj.students.map(s => String(s.maHS).trim()))];
    const { data: members, error: memberError } = await supabase.from('users').select('username,ho_ten,role,to_so').in('username', ids);
    if (memberError) throw memberError;
    if (members.length !== ids.length || members.some(s => String(s.role).toLowerCase() === 'admin')) throw new Error('Danh sách học sinh không hợp lệ.');
    if (!fullAccess && members.some(s => s.to_so !== actor.to_so)) throw new Error('Tổ trưởng chỉ được ghi nhận học sinh thuộc tổ mình.');
    const loai = batchObj.loai;
    const category = String(batchObj.danhMuc || '').trim();
    let score = Number(batchObj.diem);
    if (!['TRU', 'CONG'].includes(loai) || !category || !Number.isFinite(score)) throw new Error('Nội dung hoặc số điểm không hợp lệ.');
    const custom = category === VP_OTHER.name;
    if (custom) {
      if (!fullAccess) throw new Error('Tổ trưởng chỉ được dùng danh mục và điểm đã quy định.');
      if (!String(batchObj.chiTiet || '').trim() || (loai === 'TRU' ? score > 0 : score < 0)) throw new Error('Điểm hoặc nội dung chi tiết không hợp lệ.');
    } else {
      const config = await getVpPresetsConfig();
      if (!config) throw new Error('Không tải được danh mục. Hãy thử tải lại trang.');
      const preset = config[loai].find(p => p.name === category);
      if (!preset) throw new Error('Danh mục đã thay đổi. Hãy tải lại trang.');
      score = preset.score;
    }
    if (batchObj.doubleSaoDo === true) {
      if (String(actor.role || '').trim().toLowerCase() !== 'admin' || loai !== 'TRU' || custom) throw new Error('Chỉ GVCN được áp dụng mức trừ gấp đôi cho danh mục vi phạm.');
      score *= 2;
    }
    const today = getVNDateString();
    const currentDay = reportDate(today);
    const requestedDay = batchObj.date === undefined ? currentDay : String(batchObj.date).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDay) || reportDate(requestedDay) !== requestedDay || requestedDay > currentDay) throw new Error('Ngày ghi nhận không hợp lệ hoặc nằm trong tương lai.');
    if (requestedDay !== currentDay && String(actor.role || '').trim().toLowerCase() !== 'admin') throw new Error('Chỉ giáo viên chủ nhiệm được nhập bù ngày trước.');
    const recordDate = requestedDay === currentDay ? today : requestedDay.split('-').reverse().join('/');
    const now = Date.now();
    const rows = members.map((st, idx) => ({
      id: 'VP_' + now + '_' + crypto.randomBytes(6).toString('hex'), ma_hs: st.username, ho_ten: st.ho_ten,
      loai, danh_muc: category, diem: score,
      chi_tiet: String(batchObj.chiTiet || category).trim() + (batchObj.doubleSaoDo === true ? ' (Sao đỏ: trừ gấp đôi)' : ''), ngay_tao: recordDate,
      nguoi_nhap: String(actor.ho_ten || actor.username) + ' (' + (fullAccess ? actor.role : 'Tổ trưởng ' + actor.to_so) + ')'
    }));
    const { error } = await supabase.from('vi_pham').insert(rows);
    if (error) throw error;
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function deleteViolationRecord(id, authToken) {
  try {
    enforceRole(authToken, 'KY_LUAT');
    await supabase.from('vi_pham').delete().eq('id', String(id));
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function createFundTransaction(fundObj, authToken) {
  try {
    enforceRole(authToken, 'THU_QUY');
    await supabase.from('quy_lop').insert({
      id: 'F_' + Date.now(), loai: fundObj.loai, ten_khoan: fundObj.tenKhoan,
      so_tien: fundObj.soTien, han_dong: fundObj.hanDong || 'Không thời hạn',
      danh_sach_da_dong: '', ngay_tao: getVNDateString(), nguoi_nhap: fundObj.nguoiNhap
    });
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function updateFundPaidList(fundId, paidListArray, authToken) {
  try {
    enforceRole(authToken, 'THU_QUY');
    await supabase.from('quy_lop').update({ danh_sach_da_dong: paidListArray.join(',') }).eq('id', String(fundId));
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function deleteFundTransaction(fundId, authToken) {
  try {
    enforceRole(authToken, 'THU_QUY');
    await supabase.from('quy_lop').delete().eq('id', String(fundId));
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function addBatchBonusPoints(batchObj, authToken) {
  try {
    const actor = await currentActor(authToken);
    const full = academicRole(actor.role);
    if (!full && !(actor.is_to_truong === true && actor.to_so)) throw new Error('Không có quyền ghi điểm học tập.');
    if (!Array.isArray(batchObj?.students) || !batchObj.students.length || batchObj.students.length > 200) throw new Error('Danh sách học sinh không hợp lệ.');
    const ids = [...new Set(batchObj.students.map(s=>String(s.maHS).trim()))];
    const {data:members,error:memberError} = await supabase.from('users').select('username,ho_ten,role,to_so').in('username',ids);
    if (memberError) throw memberError;
    if (!members || members.length !== ids.length || members.some(s=>String(s.role).toLowerCase()==='admin')) throw new Error('Danh sách học sinh không hợp lệ.');
    if (!full && members.some(s=>s.to_so !== actor.to_so)) throw new Error('Tổ trưởng chỉ được ghi điểm học sinh thuộc tổ mình.');
    const count = Number(batchObj.soCong), rawScore=Number(batchObj.diem);
    const subject = String(batchObj.monHoc || '').trim(), reason=String(batchObj.lyDo || '').trim();
    if (!subject || !Number.isFinite(rawScore)) throw new Error('Môn học hoặc số điểm không hợp lệ.');
    if (!full && (!Number.isInteger(count) || count<1 || count>100 || !['plus','minus'].includes(batchObj.type))) throw new Error('Số dấu hoặc loại điểm không hợp lệ.');
    const score = full ? rawScore : count*0.25*(batchObj.type==='minus'?-1:1);
    const convention = full ? batchObj.quyUoc : `${count} ${score>=0?'cộng':'trừ'} (${count}x0.25=${score})`;
    const rows = members.map(st=>({id:'DC_'+Date.now()+'_'+crypto.randomBytes(6).toString('hex'),ma_hs:st.username,ho_ten:st.ho_ten,mon_hoc:subject,diem:score,so_cong:String(batchObj.soCong||'1'),quy_uoc:convention,ly_do:reason,ngay_tao:getVNDateString(),nguoi_nhap:String(actor.ho_ten||actor.username)+' ('+(full?actor.role:'Tổ trưởng '+actor.to_so)+')'}));
    const {error} = await supabase.from('diem_cong').insert(rows);
    if (error) throw error;
    return {success:true};
  } catch(e) { return {success:false,message:e.message}; }
}

export async function updateBonusPoint(item, authToken) {
  try {
    if (!academicRole((await currentActor(authToken)).role)) throw new Error('Không có quyền sửa hoặc xóa điểm học tập.');
    const { error } = await supabase.from('diem_cong').update({
      mon_hoc: item.monHoc, diem: item.diem, ly_do: item.lyDo
    }).eq('id', String(item.id));
    if (error) throw error;
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

export async function deleteBonusPoint(id, authToken) {
  try {
    if (!academicRole((await currentActor(authToken)).role)) throw new Error('Không có quyền sửa hoặc xóa điểm học tập.');
    const { error } = await supabase.from('diem_cong').delete().eq('id', String(id));
    if (error) throw error;
    return { success: true };
  } catch (e) { return { success: false, message: e.message }; }
}

// ================= CHUẨN HÓA VÀ KIỂM TRA DỮ LIỆU THỜI KHÓA BIỂU =================
const TKB_IDS = ['S1','S2','S3','S4','S5','C1','C2','C3','C4'];

function normaliseSubject(value) {
  const input = String(value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!input || input === '-' || input === '—') return '';
  const key = input.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = {
    chaoco: 'Chào cờ', shl: 'Sinh hoạt', sinhhoat: 'Sinh hoạt', sinhhoatlop: 'Sinh hoạt',
    hdtn: 'HĐTN-HN', hdtnhn: 'HĐTN-HN', hoatdongtrainghiemhuongnghiep: 'HĐTN-HN',
    gdktpl: 'GDKT&PL', giaoduckinhtevaphapluat: 'GDKT&PL',
    gdtc: 'GDTC', giaoducthechat: 'GDTC',
    gdqpan: 'GDQP&AN', giaoducquocphongvaanninh: 'GDQP&AN',
    gddp: 'GDĐP', noidunggiaoducdiaphuong: 'GDĐP',
    ngoaingu: 'Tiếng Anh', tienganh: 'Tiếng Anh', anh: 'Tiếng Anh',
    toan: 'Toán', toanhoc: 'Toán',
    nguvan: 'Ngữ văn', van: 'Ngữ văn',
    vatli: 'Vật lí', vatly: 'Vật lí', li: 'Vật lí', ly: 'Vật lí',
    hoahoc: 'Hóa học', hoa: 'Hóa học',
    sinhhoc: 'Sinh học', sinh: 'Sinh học',
    lichsu: 'Lịch sử', su: 'Lịch sử',
    diali: 'Địa lí', dialy: 'Địa lí', dia: 'Địa lí',
    congnghe: 'Công nghệ', tinhoc: 'Tin học'
  };
  // Không tự đoán khi nội dung không khớp danh mục; giữ nguyên để người dùng rà soát.
  return names[key] || input;
}

function validateTKBGrid(rows) {
  if (!Array.isArray(rows) || rows.length !== TKB_IDS.length) {
    return { valid: false, error: 'TKB phải có đúng 9 hàng (S1-S5, C1-C4).' };
  }
  const seen = new Set();
  const byId = new Map();
  for (const row of rows) {
    if (!row || typeof row !== 'object' || !TKB_IDS.includes(row.id) || seen.has(row.id)) {
      return { valid: false, error: 'TKB có mã tiết trùng hoặc không hợp lệ.' };
    }
    if (!Array.isArray(row.cols) || row.cols.length !== 7 ||
        row.cols.some(v => typeof v !== 'string' || v.length > 150)) {
      return { valid: false, error: `Hàng ${row.id} phải có đủ 7 ô dạng văn bản.` };
    }
    seen.add(row.id);
    byId.set(row.id, { id: row.id, cols: row.cols.map(normaliseSubject) });
  }
  return { valid: true, grid: TKB_IDS.map(id => byId.get(id)) };
}
function academicRole(role) {
  const r = String(role || '').trim().toLowerCase();
  return r === 'admin' || r === 'lopphohoctap' || r.includes('học tập') || r.includes('hoc tap');
}

function reportAccess(actor) {
  const r = String(actor.role || '').trim().toLowerCase();
  const activityOnly = ['loppholaodong','lopphovannghe'].includes(r) || /lớp phó lao động|lop pho lao dong|lớp phó văn nghệ|lop pho van nghe/.test(r);
  const classRole = r === 'admin' || academicRole(r) || isDisciplineRole(r) || activityOnly || ['loptruong','bithu','thuquy'].includes(r) || /lớp trưởng|lop truong|bí thư|bi thu|thủ quỹ|thu quy/.test(r);
  const leader = actor.is_to_truong === true && Number(actor.to_so) >= 1 && Number(actor.to_so) <= 12;
  if (!classRole && !leader) throw new Error('Chỉ GVCN, ban cán sự và tổ trưởng được sử dụng sổ chủ nhiệm.');
  return { admin: r === 'admin', activityOnly, group: classRole ? null : Number(actor.to_so), role: String(actor.role || 'STUDENT') + (leader ? ' / Tổ trưởng ' + actor.to_so : '') };
}

function reportPeriod(kind, start) {
  if (!['week','month'].includes(kind) || typeof start !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(start)) throw new Error('Kỳ báo cáo không hợp lệ.');
  const date = new Date(start + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== start || date.getUTCFullYear() < 2000 || date.getUTCFullYear() > 2100) throw new Error('Ngày không hợp lệ.');
  if (kind === 'week') date.setUTCDate(date.getUTCDate() - (date.getUTCDay()+6)%7);
  else date.setUTCDate(1);
  const first = date.toISOString().slice(0,10);
  if (kind === 'week') date.setUTCDate(date.getUTCDate()+7);
  else date.setUTCMonth(date.getUTCMonth()+1);
  return { kind, start: first, end: date.toISOString().slice(0,10) };
}

function reportDate(value) {
  const s = String(value || '').trim();
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s|$)/);
  const iso = m ? m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0') : (/^\d{4}-\d{2}-\d{2}(?:T|\s|$)/.test(s) ? s.slice(0,10) : '');
  if (!iso) return '';
  const d = new Date(iso+'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === iso ? iso : '';
}

function taskTiming(assignment, deadline, now = Date.now()) {
  const day = reportDate(deadline);
  const due = day ? Date.parse(day + 'T00:00:00+07:00') + 86400000 : null;
  if (due === null) return 'noDeadline';
  if (assignment.done !== true) return now >= due ? 'overdue' : 'pending';
  const raw = assignment.completedAt;
  const completed = typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}T.*Z$/.test(raw) ? Date.parse(raw) : NaN;
  if (!Number.isFinite(completed) || completed > now) return 'unknown';
  return completed < due ? 'onTime' : 'late';
}

async function reportRows(table, fields) {
  const rows = [];
  for (let offset=0; ; offset+=500) {
    const {data,error} = await supabase.from(table).select(fields).order('id', {ascending:true}).range(offset,offset+499);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < 500) return rows;
  }
}

async function reportStats(period, access) {
  const [users, bonus, vp, tasks, funds] = await Promise.all([
    supabase.from('users').select('username,role,to_so,is_to_truong,ho_ten').order('username').limit(1000),
    reportRows('diem_cong','id,ma_hs,diem,ngay_tao'),
    reportRows('vi_pham','id,ma_hs,loai,diem,ngay_tao'),
    reportRows('cong_viec','id,tieu_de,han_chot,ngay_tao,danh_sach_hs'),
    access.group === null ? reportRows('quy_lop','id,loai,so_tien,ngay_tao') : Promise.resolve([])
  ]);
  if (users.error) throw users.error;
  const key = v => String(v || '').trim().toLowerCase();
  const students = (users.data || []).filter(u => key(u.role) !== 'admin');
  const ids = new Set(students.filter(u => access.group === null || Number(u.to_so) === access.group).map(u => key(u.username)));
  const inPeriod = v => { const d = reportDate(v); return d && d >= period.start && d < period.end; };
  const matches = r => (access.group === null || ids.has(key(r.ma_hs))) && inPeriod(r.ngay_tao);
  const b = bonus.filter(matches), v = vp.filter(matches);
  const sum = (rows, pred) => Math.round(rows.filter(pred).reduce((n,r)=>n+Math.abs(Number(r.diem)||0),0)*100)/100;
  const stats = { students: ids.size, bonusCount:b.filter(r=>Number(r.diem)>0).length, deductionCount:b.filter(r=>Number(r.diem)<0).length, bonusPoints:sum(b,r=>Number(r.diem)>0), deductionPoints:sum(b,r=>Number(r.diem)<0), violations:v.filter(r=>r.loai==='TRU').length, good:v.filter(r=>r.loai==='CONG').length, tasks:0, assigned:0, done:0, proofRequired:0, proofAttached:0, expenses:0, rewards:0, fundItems:0, scope:access.group, capturedAt:new Date().toISOString() };
  const timingKeys = ['onTime','late','overdue','pending','unknown','noDeadline'];
  const timing = Object.fromEntries(timingKeys.map(k=>[k,0]));
  const studentMap = new Map(students.map(u=>[key(u.username),u.ho_ten]));
  const timingByStudent = new Map();
  const support = new Map();
  if (access.admin) {
    for (const u of students) support.set(key(u.username), {id:key(u.username),name:String(u.ho_ten||u.username),group:u.to_so||null,positive:0,deduction:0,violations:0,late:0,overdue:[]});
    for (const row of b) {
      const item=support.get(key(row.ma_hs));
      if (item && Number(row.diem)>0) item.positive++;
      if (item && Number(row.diem)<0) item.deduction++;
    }
    for (const row of v) {
      const item=support.get(key(row.ma_hs));
      if (item && row.loai==='CONG') item.positive++;
      if (item && row.loai==='TRU') item.violations++;
    }
  }
  const now = Date.now();
  for (const t of tasks) {
    if (!inPeriod(reportDate(t.han_chot) || t.ngay_tao)) continue;
    const all = Array.isArray(t.danh_sach_hs) ? t.danh_sach_hs : [];
    const list = all.filter(a=>a && (access.group === null || ids.has(key(a.maHS))));
    if (!list.length) continue;
    stats.tasks++;
    for (const a of list) {
      stats.assigned++;
      const state = taskTiming(a,t.han_chot,now);
      timing[state]++;
      const studentId = key(a.maHS);
      if (!timingByStudent.has(studentId)) timingByStudent.set(studentId,{ id:studentId,name:String(studentMap.get(studentId)||a.hoTen||a.maHS||''),...Object.fromEntries(timingKeys.map(k=>[k,0])) });
      timingByStudent.get(studentId)[state]++;
      const item=support.get(studentId);
      if (item && state==='late') item.late++;
      if (item && state==='overdue') item.overdue.push({title:String(t.tieu_de||'Nhiệm vụ'),deadline:reportDate(t.han_chot)});
      if (a.done === true) stats.done++;
      if (all[0]?.reqProof || a.reqProof) { stats.proofRequired++; if (a.done === true && String(a.proofUrl || '').trim()) stats.proofAttached++; }
    }
  }
  for (const f of funds.filter(r=>inPeriod(r.ngay_tao))) {
    if (f.loai==='CHI') stats.expenses += Number(f.so_tien)||0;
    if (f.loai==='THUONG') stats.rewards += Number(f.so_tien)||0;
    if (f.loai==='THU') stats.fundItems++;
  }
  const expected = students.filter(u=> { try { reportAccess(u); return true; } catch { return false; } }).map(u=>({id:key(u.username),name:u.ho_ten,role:reportAccess(u).role}));
  stats.timing = timing;
  const timingStudents = Array.from(timingByStudent.values()).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  const supportStudents=Array.from(support.values()).filter(u=>u.positive||u.deduction||u.violations||u.late||u.overdue.length).sort((a,b)=>Number(a.group||99)-Number(b.group||99)||a.name.localeCompare(b.name,'vi'));
  return {stats, expected, timingStudents, supportStudents};
}

export async function getHomeroomReport(kind, start, authToken) {
  try {
    const actor = await currentActor(authToken), access = reportAccess(actor), period = reportPeriod(kind,start);
    const author = tokenUsername(authToken);
    let closed = null;
    if (kind === 'week') {
      const saved = await supabase.from('mrvy_chot_tuan').select(access.admin ? 'closed_at,snapshot' : 'closed_at').eq('period_start',period.start).maybeSingle();
      if (saved.error) throw saved.error;
      closed = saved.data || null;
      if (closed && access.admin) {
        const snap=closed.snapshot;
        return {success:true,period,access,author,closedAt:closed.closed_at,meeting:snap.meeting,reports:snap.reports,stats:snap.stats,timingStudents:snap.timingStudents||[],supportStudents:snap.supportStudents||[],previous:snap.previous,previousPlans:snap.previousPlans||[],expected:snap.expected||[],classLabel:snap.classLabel};
      }
    }
    let query = supabase.from('mrvy_bao_cao_chu_nhiem').select('*').eq('period_kind',kind).eq('period_start',period.start).order('author_name');
    if (!access.admin) query = query.eq('author_id',author);
    const prevDay = new Date(period.start+'T00:00:00Z');
    prevDay.setUTCDate(prevDay.getUTCDate()-1);
    const previous = reportPeriod(kind,prevDay.toISOString().slice(0,10));
    let previousQuery = supabase.from('mrvy_bao_cao_chu_nhiem').select('author_name,author_role,plan').eq('period_kind',kind).eq('period_start',previous.start).eq('status','approved').order('author_name');
    if (!access.admin) previousQuery = previousQuery.eq('author_id',author);
    const [{data,error}, totals, prior] = await Promise.all([query,reportStats(period,access),previousQuery]);
    if (error) throw error;
    if (prior.error) throw prior.error;
    const previousPlans=(prior.data||[]).filter(r=>String(r.plan||'').trim());
    return {success:true, period, access, author, closedAt:closed?.closed_at||null, reports:data||[], stats:totals.stats, timingStudents:access.activityOnly?[]:totals.timingStudents, supportStudents:access.admin?totals.supportStudents:[], previous, previousPlans, expected:access.admin ? totals.expected : []};
  } catch(e) { return {success:false,message:e.message}; }
}

export async function saveHomeroomReport(input, authToken) {
  try {
    const actor = await currentActor(authToken), access = reportAccess(actor), period = reportPeriod(input.kind,input.start), author = tokenUsername(authToken);
    const {data:old,error:readError} = await supabase.from('mrvy_bao_cao_chu_nhiem').select('*').eq('period_kind',period.kind).eq('period_start',period.start).eq('author_id',author).maybeSingle();
    if (readError) throw readError;
    if (old && !['draft','returned'].includes(old.status)) throw new Error('Báo cáo đã nộp hoặc đã duyệt. GVCN cần trả lại trước khi sửa.');
    if ((old?.updated_at || '') !== (input.version || '')) throw new Error('Báo cáo đã thay đổi. Hãy tải lại.');
    const fields = {};
    for (const k of ['positives','limitations','plan','requests']) {
      fields[k] = String(input[k] || '').trim();
      if (fields[k].length > 6000) throw new Error('Mỗi nội dung tối đa 6000 ký tự.');
    }
    if (input.submit && !fields.positives && !fields.limitations && !fields.plan && !fields.requests) throw new Error('Hãy nhập nội dung trước khi nộp.');
    const row = {...fields, author_name:String(actor.ho_ten || actor.username), author_role:access.role, group_no:access.group, status:input.submit ? (access.admin?'approved':'submitted') : 'draft', updated_at:new Date().toISOString(), stats:input.submit ? (await reportStats(period,access)).stats : {} };
    let result;
    if (old) result = await supabase.from('mrvy_bao_cao_chu_nhiem').update(row).eq('id',old.id).eq('updated_at',old.updated_at).in('status',['draft','returned']).select('id').maybeSingle();
    else result = await supabase.from('mrvy_bao_cao_chu_nhiem').insert({...row,period_kind:period.kind,period_start:period.start,author_id:author}).select('id').single();
    if (result.error) throw result.error;
    if (!result.data) throw new Error('Báo cáo đã thay đổi. Hãy tải lại.');
    return {success:true};
  } catch(e) { return {success:false,message:e.message}; }
}

export async function reviewHomeroomReport(id, version, approve, feedback, authToken) {
  try {
    const actor = await currentActor(authToken);
    if (String(actor.role).toLowerCase() !== 'admin') throw new Error('Chỉ GVCN được duyệt báo cáo.');
    const note = String(feedback || '').trim();
    if (note.length > 6000 || (!approve && !note)) throw new Error('Nhập lý do trả lại (tối đa 6000 ký tự).');
    const {data,error} = await supabase.from('mrvy_bao_cao_chu_nhiem').update({status:approve?'approved':'returned',feedback:note,updated_at:new Date().toISOString()}).eq('id',String(id)).eq('updated_at',String(version)).in('status',approve?['submitted']:['submitted','approved']).select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Báo cáo đã thay đổi hoặc chưa được nộp.');
    return {success:true};
  } catch(e) { return {success:false,message:e.message}; }
}


export async function closeHomeroomWeek(input, authToken) {
  try {
    const actor = await currentActor(authToken), access = reportAccess(actor);
    if (!access.admin) throw new Error('Chỉ GVCN được chốt tuần.');
    const period = reportPeriod('week', input.start);
    const today = new Date(Date.now()+7*3600000).toISOString().slice(0,10);
    const date = String(input.date||'');
    if (reportDate(date)!==date || !date || date>today || date<period.start) throw new Error('Ngày sinh hoạt phải hợp lệ, từ đầu tuần báo cáo đến hôm nay.');
    const meeting={date};
    for (const [key,max] of Object.entries({location:300,chair:200,secretary:200,attendance:300,conclusion:6000})) {
      meeting[key]=String(input[key]||'').trim();
      if (meeting[key].length>max) throw new Error('Nội dung biên bản quá dài.');
    }
    if (!meeting.conclusion) throw new Error('Nhập kết luận và kế hoạch đã thống nhất trước khi chốt.');
    if (!input.versions || typeof input.versions!=='object' || Array.isArray(input.versions)) throw new Error('Hãy tải lại báo cáo.');
    const current=await getHomeroomReport('week',period.start,authToken);
    if (!current.success) throw new Error(current.message);
    if (current.closedAt) throw new Error('Tuần đã chốt.');
    if (current.reports.some(r=>r.author_id===current.author&&r.status!=='approved')) throw new Error('Nhận xét GVCN chưa được lưu chính thức.');
    const versions=Object.fromEntries(current.reports.filter(r=>r.status==='approved').map(r=>[r.id,r.updated_at]));
    if (Object.keys(versions).length!==Object.keys(input.versions).length || Object.entries(versions).some(([k,v])=>v!==input.versions[k])) throw new Error('Báo cáo đã thay đổi. Hãy tải lại trước khi chốt.');
    const cfg=await getPublicAppConfig();
    const snap={meeting,stats:current.stats,timingStudents:current.timingStudents,supportStudents:current.supportStudents,previous:current.previous,previousPlans:current.previousPlans,expected:current.expected,classLabel:String(cfg.headerSlogan||'').split(' - ')[0]};
    const {data,error}=await supabase.rpc('mrvy_close_week',{p_start:period.start,p_actor:tokenUsername(authToken),p_snapshot:snap,p_versions:versions});
    if(error) throw error;
    return {success:true,closedAt:data};
  } catch(e) { return {success:false,message:e.message}; }
}
