import fs from 'node:fs/promises';
import path from 'node:path';
import { FileBlob, SpreadsheetFile } from '@oai/artifact-tool';

const mode = process.argv[2];
const source = process.argv[3];
const outDir = process.argv[4];
const target = path.join(outDir, 'Test_TELIET.reviewed.xlsx');
const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(source));

if (mode === 'preview') {
  for (const [sheetName, range, fileName] of [
    ['Summary', 'B2:G25', 'summary-before.png'],
    ['Test Cases', 'B2:J16', 'cases-before.png'],
    ['White Box', 'B2:G31', 'whitebox-login-before.png'],
    ['White Box', 'B33:G63', 'whitebox-register-before.png'],
    ['Execution', 'B2:J16', 'execution-before.png'],
  ]) {
    const blob = await wb.render({ sheetName, range, scale: 1, format: 'png' });
    await fs.writeFile(path.join(outDir, fileName), new Uint8Array(await blob.arrayBuffer()));
  }
  for (const [sheetName, range] of [['Summary','B2:G25'],['Test Cases','B2:J16'],['White Box','B5:I63'],['Execution','B6:J16']]) {
    const result = await wb.inspect({kind:'region', sheetId:sheetName, range, maxChars:6000, tableMaxRows:80, tableMaxCols:12, tableMaxCellChars:220});
    console.log(`\n## ${sheetName} ${range}\n${result.ndjson}`);
  }
} else if (mode === 'edit') {
  const build = 'App 1.0.0; HEAD 94d8c5a; app/login.tsx không đổi cục bộ';
  const environment = 'Firebase Emulator Auth/Firestore (demo-teliet-test); Expo Web bundle đã build; UI Android chưa chạy, chưa có ADB/device.';
  const summary = wb.worksheets.getItem('Summary');
  const cases = wb.worksheets.getItem('Test Cases');
  const white = wb.worksheets.getItem('White Box');
  const execution = wb.worksheets.getItem('Execution');

  summary.getRange('F6').values = [[build]];
  summary.getRange('C15').values = [['handleLogin = 3; handleRegister = 6; hai cách tính V(G) khớp']];
  summary.getRange('C16').values = [['CFG đã đối chiếu mã tại HEAD 94d8c5a. handleLogin hiện không còn nhánh so sánh hai biến user. Độ bao phủ nhánh chưa đo bằng công cụ.']];
  summary.getRange('C24').values = [['Firebase Emulator Auth/Firestore (demo-teliet-test) đã smoke test. Expo Web bundle thành công. 10 ca giao diện chưa thực thi; Android ADB/device chưa có.']];
  summary.getRange('C25').values = [['Chưa ghi nhận lỗi ứng dụng. 10 ca giao diện chưa chạy. Smoke test Auth/Firestore riêng đã qua.']];

  cases.getRange('H11:I11').values = [[
    '1. Nhập email và mật khẩu test hợp lệ.\n2. Chọn Đăng nhập.\n3. Chọn OK trên thông báo thành công.',
    'Firebase Auth xác thực thành công và AuthContext nhận user. Ứng dụng hiển thị thông báo thành công; sau khi chọn OK mới chuyển tới Home.'
  ]];
  cases.getRange('J8:J9').values = [['BVA presence; EP; MC/DC'], ['BVA presence; EP; MC/DC']];
  cases.getRange('J12').values = [['EP; BVA presence; short-circuit; MC/DC']];

  white.getRange('B6:I7').values = [
    ['handleLogin', 'app/login.tsx:14–33', 8, 9, 2, 3, 3, 'P = 1 guard thiếu trường + 1 cạnh ngoại lệ Auth → catch.'],
    ['handleRegister', 'app/register.tsx:16–46', 14, 18, 5, 6, 6, 'P = 1 guard thiếu trường + 2 cạnh ngoại lệ bất đồng bộ + 2 quyết định ánh xạ lỗi.'],
  ];
  white.getRange('B9').values = [['CFG handleLogin theo mã tại HEAD 94d8c5a']];
  white.getRange('B11:D18').values = [
    ['L1', 'Bắt đầu', 'L1 → L2'],
    ['L2', 'if (!email || !password)', 'Đúng → L3; Sai → L5'],
    ['L3', 'Alert thiếu thông tin', 'L3 → L4'],
    ['L4', 'return', 'L4 → L8'],
    ['L5', 'signInWithEmailAndPassword', 'Thành công → L6; ném lỗi → L7'],
    ['L6', 'Alert đăng nhập thành công; OK → /home', 'L6 → L8'],
    ['L7', 'catch(error); Alert(error.message)', 'L7 → L8'],
    ['L8', 'Kết thúc', '—'],
  ];
  white.getRange('B19:D23').clear({applyTo:'contents'});
  white.getRange('B27:F29').values = [
    ['L-P1', 'L1–L2(T)–L3–L4–L8', 'TC-AUTH-01: email/password rỗng', 'Cảnh báo bắt buộc; return; không gọi Auth.', 'Có; đã phân tích tĩnh, chưa chạy UI'],
    ['L-P2', 'L1–L2(F)–L5(exception)–L7–L8', 'TC-AUTH-04: Auth trả lỗi', 'Hiển thị lỗi; vẫn ở Login.', 'Có; đã phân tích tĩnh, chưa chạy UI'],
    ['L-P3', 'L1–L2(F)–L5(normal)–L6–L8', 'TC-AUTH-05: tài khoản test hợp lệ', 'Hiển thị thông báo; sau OK chuyển tới Home.', 'Có; đã phân tích tĩnh, chưa chạy UI'],
  ];
  white.getRange('B30:F31').clear({applyTo:'contents'});
  white.getRange('F52:F57').values = [
    ['Có; đã phân tích tĩnh, chưa chạy handler UI'],
    ['Có; đã phân tích tĩnh, chưa chạy handler UI'],
    ['Có; đã phân tích tĩnh, chưa chạy handler UI'],
    ['Có; đã phân tích tĩnh, chưa chạy handler UI'],
    ['Có; Auth/Firestore API smoke riêng qua, handler UI chưa chạy'],
    ['Có; rủi ro đã phân tích, chưa tái hiện qua handler'],
  ];
  white.getRange('C61').values = [['handleLogin hiện có guard trường rỗng và lời gọi signIn trong try/catch. Mã tại HEAD không còn phép so sánh user == userCredential.user.']];
  white.getRange('C63').values = [['Đã rà CFG và các đường cơ sở tĩnh. Chưa đo độ bao phủ nhánh bằng công cụ nên chưa kết luận đạt mục tiêu ≥80%. Smoke riêng: 4 kiểm tra Auth và ghi/đọc Firestore đều qua.']];

  execution.getRange('E7:E16').values = Array.from({length:10}, () => [build]);
  execution.getRange('F7:F16').values = Array.from({length:10}, () => [environment]);
  execution.getRange('G7:G16').values = Array.from({length:10}, () => ['Not run']);
  execution.getRange('H7:H16').values = Array.from({length:10}, () => ['Chưa chạy thao tác giao diện. Để Long thực thi và ghi kết quả thực tế.']);
  execution.getRange('I7:I16').values = Array.from({length:10}, () => ['Chưa có ảnh/log giao diện.']);  execution.getRange('D7:D16').clear({applyTo:'contents'});

  summary.getRange('B16:F16').format.rowHeight = 36;
  summary.getRange('B24:F25').format.rowHeight = 38;
  cases.getRange('B11:J11').format.rowHeight = 48;
  white.getRange('B27:F29').format.rowHeight = 38;
  execution.getRange('B7:J16').format.rowHeight = 40;

  wb.recalculate();
  const result = await SpreadsheetFile.exportXlsx(wb);
  await result.save(target);
  const saved = await SpreadsheetFile.importXlsx(await FileBlob.load(target));
  for (const [sheetName, range, fileName] of [
    ['Summary', 'B2:G25', 'summary-after.png'],
    ['Test Cases', 'B2:J16', 'cases-after.png'],
    ['White Box', 'B2:G31', 'whitebox-login-after.png'],
    ['White Box', 'B33:G63', 'whitebox-register-after.png'],
    ['Execution', 'B2:J16', 'execution-after.png'],
  ]) {
    const blob = await saved.render({sheetName, range, scale:1, format:'png'});
    await fs.writeFile(path.join(outDir,fileName),new Uint8Array(await blob.arrayBuffer()));
  }
  for (const [sheetName, range] of [['Summary','E5:F6'],['Summary','B13:C25'],['Test Cases','B10:J12'],['White Box','B5:I31'],['White Box','B50:F63'],['Execution','B6:I16']]) {
    const check = await saved.inspect({kind:'region',sheetId:sheetName,range,maxChars:7000,tableMaxRows:40,tableMaxCols:10,tableMaxCellChars:220});
    console.log(`\n## SAVED ${sheetName} ${range}\n${check.ndjson}`);
  }
  console.log(`\nEXPORTED ${target}`);
} else {
  throw new Error('Unknown mode');
}


