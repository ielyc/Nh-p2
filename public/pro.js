// Nhịp nâng cấp trên trang quản lý: giao diện sáng/tối, Trung tâm điều phối, Hồ sơ lô 360 (hải trình, thời tiết,
// mô hình 3D, giải trình, phát lại agent, DEM/DET và L/C, soạn tin 4 bên), Kiểm chứng và kiểm thử, ứng phó sự cố, Demo 3 màn.
(() => {
  const E = N.E;
  const lsGet = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* bỏ qua */ } };

  // ---------- giao diện sáng / tối ----------
  const applyTheme = (t) => { document.documentElement.dataset.theme = t; lsSet('nhipTheme', t); };
  applyTheme('dark');

  // ---------- ngôn ngữ giao diện: Việt, Anh, Trung, Hàn ----------
  const LANGS = { vi: 'Tiếng Việt', en: 'English', zh: '中文', ko: '한국어' };
  let LANG = lsGet('nhipLang', 'vi'); if (!LANGS[LANG]) LANG = 'vi';
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG;
  const D = {};
  ('Tổng quan|Overview|总览|개요;Bản nộp|Submissions|提交文件|제출물;AI Agent|AI Agent|AI 智能体|AI 에이전트;Hồ sơ lô 360|Shipment 360|货运 360|화물 360;Giao việc|Assign work|分派任务|업무 배정;Công việc|Tasks|任务|업무;Lô hàng|Shipments|货运批次|화물;Nhân sự và vai trò|Team and roles|人员与角色|팀과 역할;Sự cố|Incidents|事故|사고;Tài liệu demo|Sample files|示例文件|샘플 파일;Kiến thức|Knowledge|知识库|지식;Báo cáo tuần|Weekly report|周报|주간 보고;Hỏi Nhịp|Ask Nhịp|问 Nhịp|Nhịp에게 묻기;Nhật ký|Activity log|日志|활동 기록;Cài đặt và kết nối|Settings|设置与连接|설정 및 연결;Kết nối|Connections|连接|연결;Dữ liệu thật|Live data|实时数据|실시간 데이터;Tất cả lô|All shipments|全部批次|전체 화물;Rủi ro thấp|Low risk|低风险|낮은 위험;Rủi ro trung bình|Medium risk|中风险|중간 위험;Rủi ro cao|High risk|高风险|높은 위험;Đang mở|Open|进行中|진행 중;Quá hạn|Overdue|已逾期|기한 초과;Vướng|Blocked|受阻|막힘;Đã xong|Done|已完成|완료;Tất cả|All|全部|전체;Mã|Code|编号|코드;Việc|Task|任务|업무;Người làm|Owner|负责人|담당자;Hạn|Due|截止|기한;Trạng thái|Status|状态|상태;Chưa nhận|Not accepted|未接收|미수락;Chờ việc trước|Waiting|等待前序|선행 대기;Đang làm|In progress|处理中|진행 중;Xong|Done|完成|완료;Nộp file|Submit file|提交文件|파일 제출;Thu gọn|Collapse|收起|접기;Xem và duyệt|Review|查看并审批|검토;Hải trình và thời tiết|Voyage and weather|航程与天气|항로와 날씨;Mô hình 3D|3D model|3D 模型|3D 모델;Giải trình và phát lại|Explain and replay|决策解释与回放|설명과 재생;DEM/DET và L/C|DEM/DET and L/C|滞箱费与信用证|DEM/DET 및 L/C;Soạn tin 4 bên|Drafts for 4 parties|四方消息草稿|4자 메시지 초안;Quét thời tiết|Scan weather|扫描天气|날씨 조회;Quét lại|Rescan|重新扫描|다시 조회;Căn khung|Fit view|适配视图|화면 맞춤;Đổi nền bản đồ|Change basemap|切换底图|지도 변경;Mô phỏng hành trình|Play voyage|模拟航程|항로 재생;Hải trình tham khảo|Reference route|参考航线|참고 항로;Cảng đi|Port of loading|起运港|선적항;Cảng đến|Port of discharge|目的港|양하항;An toàn|Safe|安全|안전;Theo dõi|Watch|关注|주의;Cảnh báo|Alert|警报|경보;Lỗi nguồn|Source error|数据源错误|출처 오류;Lưu và tính lại|Save and recalculate|保存并重新计算|저장 후 재계산;Đóng|Close|关闭|닫기;Mô phỏng và dự báo sự cố|Incident simulation and forecast|事故模拟与预测|사고 시뮬레이션 및 예측;Chạy mô phỏng|Run simulation|运行模拟|시뮬레이션 실행;Kiểm chứng và kiểm thử|Verification and tests|核验与测试|검증 및 테스트;Chạy 12 kiểm thử|Run 12 tests|运行 12 项测试|테스트 12개 실행;Mở hồ sơ lô 360|Open Shipment 360|打开货运 360|화물 360 열기;Mô phỏng sự cố|Simulate incidents|模拟事故|사고 시뮬레이션;Kiểm chứng dữ liệu|Verify data|核验数据|데이터 검증;Xác nhận tiếp nhận|Acknowledge|确认接手|접수 확인;Số liệu theo hợp đồng|Contract terms|合同条款|계약 조건;Tự điền từ văn bản|Auto-fill from document|从文件自动填写|문서에서 자동 입력;Chọn tệp|Choose file|选择文件|파일 선택;Dán nội dung|Paste text|粘贴内容|내용 붙여넣기;Điểm yếu từng lô|Weak spots per shipment|各批次薄弱环节|화물별 취약점;Mở sự cố thật|Open real incident|创建真实事故|실제 사고 등록;Phát hiện|Detected|发现|감지;Phân công|Assigned|分派|배정;Đã báo|Notified|已通知|통보됨;Đã xác nhận|Acknowledged|已确认|확인됨;Đang xử lý|Handling|处理中|처리 중;Đã đóng|Closed|已关闭|종료;Ngôn ngữ|Language|语言|언어;Agent tự làm|Agent did|智能体已完成|에이전트 처리;Ai làm|Who|负责人|담당자;Ai đang trễ?|Who is late?|谁逾期了？|누가 늦었나요?;Ai đang vướng?|Who is blocked?|谁受阻？|누가 막혔나요?;Báo vắng và bàn giao việc|Report absence and hand over|报告缺勤并交接|부재 보고 및 인계;Bắt đầu với booking mẫu|Start with a sample booking|从示例订舱开始|샘플 부킹으로 시작;Chép|Copy|复制|복사;Chưa nộp|Not submitted|未提交|미제출;Chọn file mẫu|Choose a sample file|选择示例文件|샘플 파일 선택;Chờ bạn duyệt|Waiting for your approval|等待您审批|승인 대기;Chứng từ|Documents|单证|서류;Con người quyết|People decide|由人决定|사람이 결정;Còn lại|Remaining|剩余|남음;Cần bạn quyết định|Needs your decision|需要您决定|결정 필요;Duyệt|Approve|审批|승인;Dùng email báo sự cố mẫu|Use a sample incident email|使用示例事故邮件|샘플 사고 이메일 사용;Dùng để|Used for|用途|용도;Dự báo và sự cố|Forecast and incidents|预测与事故|예측과 사고;Ghi sự cố và phân công|Log incident and assign|记录事故并分派|사고 기록 및 배정;Giới hạn|Limits|限制|제한;Giờ gửi tóm tắt cuối ngày|Daily summary time|每日汇总时间|일일 요약 시간;Gợi ý cho tuần tới|Suggestions for next week|下周建议|다음 주 제안;Gợi ý tuần tới|Next week suggestions|下周建议|다음 주 제안;Gửi email kèm Excel và Word|Email with Excel and Word|发送附 Excel 和 Word 的邮件|Excel·Word 첨부 이메일 발송;Gửi email thử|Send test email|发送测试邮件|테스트 이메일 발송;Hiện link của cả đội|Show team links|显示团队链接|팀 링크 보기;Hỏi|Ask|提问|질문;Khoá kết nối|Connection keys|连接密钥|연결 키;Khôi phục|Restore|恢复|복원;Kiểm tra lại|Check again|重新检查|다시 확인;Kịch bản thử ngoại lệ|Exception test scenarios|异常测试场景|예외 테스트 시나리오;Kiểm thử logic T01 tới T12|Logic tests T01 to T12|逻辑测试 T01 至 T12|로직 테스트 T01~T12;Loại|Type|类型|유형;Là gì|What it is|是什么|정의;Lô|Shipment|批次|화물;Lưu cài đặt|Save settings|保存设置|설정 저장;Lưu lịch|Save schedule|保存日程|일정 저장;Lưu nhân sự|Save team|保存人员|팀 저장;Lưu và kiểm tra|Save and check|保存并检查|저장 후 확인;Lịch chạy mỗi phút|Runs every minute|每分钟运行|매분 실행;Lỗi|Error|错误|오류;Lỗi hay gặp|Common mistakes|常见错误|흔한 실수;Mô tả|Description|描述|설명;Mở hoặc tải file|Open or download file|打开或下载文件|파일 열기 또는 다운로드;Mức tự chủ và lịch nhắc|Autonomy and reminders|自主程度与提醒|자율 수준과 알림;Nghỉ phép|Leave|休假|휴가;Nguồn|Source|来源|출처;Nguồn tham khảo|References|参考来源|참고 자료;Nhận tin Zalo và lịch chạy|Zalo messages and schedule|Zalo 消息与运行计划|Zalo 메시지와 실행 일정;Nhập nhân sự từ file|Import team from file|从文件导入人员|파일에서 팀 가져오기;Nhắc trước hạn (giờ)|Remind before due (hours)|截止前提醒（小时）|기한 전 알림(시간);Nhắc và báo trễ|Reminders and late alerts|提醒与逾期通知|알림 및 지연 경보;Nhịp chia việc theo vai trò|Nhịp splits work by role|Nhịp 按角色分派任务|Nhịp가 역할별로 업무 분배;Nhịp vừa làm gì|What Nhịp just did|Nhịp 刚做了什么|Nhịp가 방금 한 일;Nói|Speak|语音|말하기;Năng lực và dự phòng|Skills and backup|能力与备岗|역량과 백업;Nối webhook Zalo|Connect Zalo webhook|连接 Zalo Webhook|Zalo 웹훅 연결;Nội dung|Content|内容|내용;Phân tích|Analyze|分析|분석;Phí|Fees|费用|비용;Phòng rủi ro cho từng lô|Risk prevention per shipment|各批次风险防范|화물별 위험 예방;Phụ trách|In charge|负责|담당;Quy trình FCL|FCL process|整箱流程|FCL 프로세스;Rủi ro cần để ý|Risks to watch|需关注的风险|주의할 위험;Sao lưu toàn bộ|Back up everything|全部备份|전체 백업;Sức khoẻ nguồn dữ liệu|Data source health|数据源状态|데이터 출처 상태;Thuật ngữ|Glossary|术语|용어;Thêm người|Add person|添加人员|인원 추가;Thông báo|Notifications|通知|알림;Tiếng Việt|Tiếng Việt|Tiếng Việt|Tiếng Việt;Toàn bộ nhật ký|Full log|全部日志|전체 기록;Trang việc riêng của từng người|Personal task pages|个人任务页面|개인 업무 페이지;Tình hình hôm nay|Today|今日概况|오늘 현황;Tình trạng việc|Task status|任务状态|업무 상태;Tìm|Search|搜索|검색;Tải Excel|Download Excel|下载 Excel|Excel 다운로드;Tải Word|Download Word|下载 Word|Word 다운로드;Tất cả bản đã nộp|All submissions|全部提交|전체 제출물;Tự gửi|Auto send|自动发送|자동 발송;Vai trò|Role|角色|역할;Việc đang mở|Open tasks|进行中的任务|진행 중 업무;Vòng làm việc của agent|Agent loop|智能体工作循环|에이전트 작업 루프;Xem trước|Preview|预览|미리보기;Xem và in|View and print|查看并打印|보기 및 인쇄;Xong và bàn giao|Done and handed over|完成并交接|완료 및 인계;Xuất CSV|Export CSV|导出 CSV|CSV 내보내기;Xếp loại|Rating|评级|등급;Điểm|Score|分数|점수;Đúng hạn|On time|按时|정시;Đăng xuất trang này|Sign out|退出登录|로그아웃;Đưa vào Nhịp|Send to Nhịp|导入 Nhịp|Nhịp에 넣기;Địa chỉ|Address|地址|주소;Đọc to câu trả lời|Read answers aloud|朗读回答|답변 읽어 주기;Đội ngũ|Team|团队|팀;Phương thức|Method|方式|방식;Hải quan làm gì|What customs does|海关职责|세관 업무;Mức độ:|Severity:|程度：|강도:;Bây giờ|Now|当前|현재;Sau sự cố|After incident|事故后|사고 후;Mốc|Milestone|节点|기준점;Nên làm ngay|Do now|立即处理|즉시 할 일;Xoá kết quả|Clear result|清除结果|결과 지우기;Mở sự cố thật cho lô này|Open a real incident for this shipment|为该批次创建真实事故|이 화물에 실제 사고 등록;Chạy trên bản sao, không nhắn ai|Runs on a copy, messages no one|在副本上运行，不发送消息|복사본에서 실행, 메시지 없음;Kịch bản|Scenario|场景|시나리오;Phát các công đoạn|Play the stages|播放各环节|단계 재생;Dừng|Stop|停止|정지;Mô phỏng · giờ đã tua|Simulation · clock shifted|模拟 · 时间已快进|시뮬레이션 · 시간 이동;Đang dùng mặc định|Using defaults|使用默认值|기본값 사용 중;Bạn nhập|Entered by you|您填写|직접 입력;Nhịp tự điền từ văn bản|Auto-filled by Nhịp|Nhịp 已从文件自动填写|Nhịp가 문서에서 자동 입력;Đọc đoạn đã dán|Read pasted text|读取粘贴内容|붙여넣은 내용 읽기').split(';').forEach((r) => { const [vi, en, zh, ko] = r.split('|'); D[vi] = { en, zh, ko }; });
  function translate() {
    if (LANG === 'vi') return;
    const roots = ['nav', 'proBar', 'lobarWrap', 'view', 'drawer'].map((id) => $(id)).filter(Boolean).concat([...document.querySelectorAll('.side .conn, .nb-head, .nb-sug')]);
    roots.forEach((root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const list = []; while (w.nextNode()) list.push(w.currentNode); list.forEach((n) => { const t = n.nodeValue.trim(); if (!t) return; const m = t.match(/^(.+?)\s*(\(\d+\))$/); const base = m ? m[1] : t; const tr = D[base] && D[base][LANG]; if (tr) n.nodeValue = n.nodeValue.replace(t, tr + (m ? ' ' + m[2] : '')); }); });
    document.querySelectorAll('#view input[placeholder], #view textarea[placeholder]').forEach((i) => { const t = i.getAttribute('placeholder'); if (D[t] && D[t][LANG]) i.setAttribute('placeholder', D[t][LANG]); });
  }
  window.NhipLang = () => LANG;
  document.addEventListener('change', (e) => { if (e.target.id === 'langSel') { LANG = e.target.value; lsSet('nhipLang', LANG); document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG; e.target.blur(); if (LANG === 'vi') { location.reload(); return; } render(); banner({ en: 'Switched to English. The Nhịp assistant now replies in English.', zh: '已切换为中文，Nhịp 助手将用中文回复。', ko: '한국어로 전환했습니다. Nhịp 도우미가 한국어로 답합니다.' }[LANG], 'ok'); } });

  // ---------- trang mới trên thanh bên ----------
  const at = PAGES.findIndex((p) => p[0] === 'agent');
  PAGES.splice(at + 1, 0, ['voyage', 'Hồ sơ lô 360']);
  for (let i = PAGES.length - 1; i >= 0; i--) if (PAGES[i][0] === 'demo') PAGES.splice(i, 1);
  LOBAR_PAGES.push('voyage');

  // ---------- phần tử giữ nguyên khi trang vẽ lại (bản đồ, mô hình 3D) ----------
  const KEEP = {};
  const keepSlot = (key, sig) => '<div class="keep" data-keep="' + key + '" data-sig="' + h(sig) + '"></div>';
  function restoreKeeps() {
    document.querySelectorAll('[data-keep]').forEach((slot) => {
      const k = slot.dataset.keep, kept = KEEP[k];
      if (kept && kept.sig === slot.dataset.sig && kept.el) { slot.replaceWith(kept.el); if (kept.onShow) kept.onShow(); }
      else { if (kept && kept.destroy) kept.destroy(); delete KEEP[k]; if (MOUNT[k]) MOUNT[k](slot); }
    });
    Object.keys(KEEP).forEach((k) => { if (KEEP[k].el && !document.body.contains(KEEP[k].el)) { /* giữ trong bộ nhớ để gắn lại */ } });
  }
  const MOUNT = {};

  // ---------- thanh trên cùng: chế độ dữ liệu, Demo 3 màn, giao diện ----------
  function paintTopbar() {
    const top = document.querySelector('header.top'); if (!top || !S) return;
    let el = $('proBar'); if (!el) { el = document.createElement('div'); el.id = 'proBar'; el.className = 'probar'; top.insertBefore(el, top.firstChild); }
    const sim = S.offsetMs ? '<span class="mode sim" title="Đồng hồ demo đang tua ' + h(U.dur(S.offsetMs).replace(/^(còn|quá) /, '')) + '">Mô phỏng · giờ đã tua</span>' : '<span class="mode live">Dữ liệu thật</span>';
    const inc = (S.incidents || []).filter((i) => i.status !== 'closed').length, esc = (S.incidents || []).filter((i) => i.status !== 'closed' && i.escalated && !i.ack).length;
    el.innerHTML = sim + '<span class="pb-clock">' + h(U.when(now())) + '</span>' + (inc ? '<a class="pb-alert' + (esc ? ' esc' : '') + '" href="#incidents">' + inc + ' sự cố mở' + (esc ? ', ' + esc + ' leo thang' : '') + '</a>' : '') + '<span class="pb-sp"></span><label class="pb-lang"><span class="sr">Ngôn ngữ</span><select id="langSel" aria-label="Ngôn ngữ">' + Object.entries(LANGS).map(([k, v]) => '<option value="' + k + '"' + (k === LANG ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>';
  }

  // ---------- biểu đồ nhỏ ----------
  const spark = (vals, cls) => { const max = Math.max(1, ...vals), w = 92, hh = 28; const pts = vals.map((v, i) => (i * w / Math.max(1, vals.length - 1)).toFixed(1) + ',' + (hh - 3 - (v / max) * (hh - 6)).toFixed(1)).join(' '); return '<svg class="spark ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + hh + '" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
  const perDay = (pred, days = 7) => { const out = Array(days).fill(0), t0 = new Date(now()); t0.setHours(0, 0, 0, 0); const base = t0.getTime() - (days - 1) * 864e5; (S.log || []).forEach((l) => { if (pred(l)) { const i = Math.floor((l.at - base) / 864e5); if (i >= 0 && i < days) out[i]++; } }); return out; };

  // ---------- Trung tâm điều phối: phần đầu trang Tổng quan ----------
  function heroHtml() {
    const act = S.shipments.filter((s) => s.status !== 'cancelled' && S.tasks.some((t) => t.shipmentId === s.id && OPEN.includes(t.status)));
    const open = S.tasks.filter((t) => OPEN.includes(t.status)), late = open.filter(isLate).length;
    const day = 864e5, auto = (S.log || []).filter((l) => now() - l.at < day && ['assign', 'handoff', 'remind', 'forecast', 'incident', 'escalate', 'agent', 'send'].includes(l.kind)).length;
    const pend = S.approvals.filter((a) => a.status === 'pending').length, inc = (S.incidents || []).filter((i) => i.status !== 'closed').length;
    const k = (lab, val, sub, tone, sp) => '<div class="kc ' + tone + '"><div class="kc-top"><span>' + lab + '</span>' + (sp || '') + '</div><b>' + val + '</b><small>' + sub + '</small></div>';
    const worst = act.map((s) => [s, riskOf(s)]).sort((a, b) => b[1].score - a[1].score)[0];
    return '<section class="cmdc"><div class="cmdc-h"><div><span class="hero-tag">Trung tâm điều phối · ' + (S.offsetMs ? 'mô phỏng' : 'dữ liệu thật') + '</span><h2>' + act.length + ' lô đang chạy' + (worst ? ', cần chú ý nhất: ' + h(worst[0].code) : '') + '</h2><p class="meta">' + (worst ? h(nextCut(worst[0])) + '. ' : '') + 'Nhịp tự giao việc, nhắc hạn, dự báo trễ và mở sự cố; người chỉ duyệt phần dính tới khách, tiền và trách nhiệm.</p></div><div class="row"><button class="pri" data-act="goVoyage">Mở hồ sơ lô 360</button><button data-go="incidents">Mô phỏng sự cố</button><button class="ghost" data-go="settings">Kiểm chứng dữ liệu</button></div></div>' +
      '<div class="kgrid">' + k('Việc đang mở', open.length, late ? late + ' việc trễ' : 'không có việc trễ', late ? 'bad' : 'ok', spark(perDay((l) => l.kind === 'done'), 'ok')) + k('Nhịp tự làm 24 giờ', auto, 'giao việc, nhắc, dự báo, sự cố', 'info', spark(perDay((l) => ['assign', 'handoff', 'remind', 'forecast', 'send'].includes(l.kind)), 'info')) + k('Chờ bạn quyết', pend, pend ? 'duyệt ở mục Cần bạn quyết' : 'không có gì chờ', pend ? 'warn' : 'ok', spark(perDay((l) => l.kind === 'approve'), 'warn')) + k('Sự cố đang mở', inc, inc ? 'xem Ứng phó sự cố' : 'mọi thứ ổn', inc ? 'bad' : 'ok', spark(perDay((l) => l.kind === 'incident'), 'bad')) + '</div></section>';
  }

  // ---------- Ứng phó sự cố: thanh 6 bước, xác nhận, leo thang ----------
  // ---------- mô phỏng sự cố trước khi nó xảy ra ----------
  const SIM = { ship: null, kind: 'docs_late', amount: null, res: null };
  let weakCache = { key: '', list: [] };
  const hrs = (ms) => { const x = Math.round(ms / 3600e3); return x >= 48 ? Math.round(x / 24) + ' ngày' : x + ' giờ'; };
  const slackTxt = (ms, done) => done ? 'đã xong' : (ms >= 0 ? 'dư ' : 'trễ ') + U.dur(Math.abs(ms)).replace(/^(còn|quá) /, '');
  function weakAll() {
    const ships = S.shipments.filter((x) => x.status !== 'closed');
    const key = ships.map((x) => x.id).join(',') + '|' + S.tasks.map((t) => t.status[0] + (t.effort || 0)).join('') + '|' + Math.floor(E.clock(S) / 600000);
    if (weakCache.key !== key) { weakCache = { key, list: ships.map((sh) => ({ sh, w: E.weakSpots(S, sh).slice(0, 3) })) }; }
    return weakCache.list;
  }
  function simResHtml(r) {
    if (!r) return '<p class="meta">Chọn lô, kịch bản và mức độ rồi bấm Chạy mô phỏng. Nhịp chạy trên bản sao dữ liệu, không đổi việc thật và không nhắn cho ai.</p>';
    if (r.error) return '<p class="err-t">' + h(r.error) + '</p>';
    const eta = r.etaBefore && r.etaAfter && r.etaAfter !== r.etaBefore ? ', ETA ' + U.when(r.etaBefore) + ' thành ' + U.when(r.etaAfter) : '';
    const dd = r.ddBefore.rateSet && r.ddAfter.cost !== r.ddBefore.cost ? '<p>Phí lưu cont dự kiến: ' + U.money(r.ddBefore.cost) + ' thành <b>' + U.money(r.ddAfter.cost) + '</b></p>' : '';
    const lossH = Math.round(r.loss / 3600e3);
    return '<div class="simsum ' + (r.broke ? 'bad' : lossH >= 6 ? 'warn' : 'ok') + '"><b>' + (r.broke ? 'Vỡ thêm ' + r.broke + ' mốc' : lossH >= 1 ? 'Lùi thêm ' + hrs(r.loss) + ' ở ' + h(r.lossAt) : 'Gần như không ảnh hưởng') + '</b><span>Nếu ' + h(r.label.toLowerCase()) + ' ' + r.amount + ' ' + r.unit + ': rủi ro ' + r.riskBefore + ' thành ' + r.riskAfter + ' điểm' + eta + '.</span>' + (r.lateBefore.length ? '<span class="meta">Đang trễ sẵn trước khi có sự cố: ' + r.lateBefore.map(h).join(', ') + '</span>' : '') + '</div>' +
      '<table class="tbl simt"><thead><tr><th>Mốc</th><th>Hạn</th><th>Bây giờ</th><th>Sau sự cố</th></tr></thead><tbody>' + r.anchors.map((a) => '<tr class="' + (a.broke ? 'broke' : '') + '"><td>' + h(a.label) + '</td><td>' + (a.cut ? U.when(a.cut) : '') + '</td><td>' + slackTxt(a.before, a.done) + '</td><td><b class="' + (a.done ? '' : a.after < 0 ? 'bad-t' : a.after < 6 * 3600e3 ? 'warn-t' : 'ok-t') + '">' + slackTxt(a.after, a.done) + '</b></td></tr>').join('') + '</tbody></table>' + dd +
      (r.notes.length ? '<ul class="meta">' + r.notes.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') +
      (r.who.length ? '<p>Người bị ảnh hưởng: <b>' + r.who.map(h).join(', ') + '</b></p>' : '') +
      (r.acts.length ? '<h3 class="sub3">Nên làm ngay</h3><ol class="simacts">' + r.acts.map((x) => '<li>' + h(x) + '</li>').join('') + '</ol>' : '') +
      (r.kb ? '<details><summary>Cách xử lý theo kinh nghiệm ngành: ' + h(r.kb.q || r.kb.title || '') + '</summary><p class="meta">' + h((r.kb.a || r.kb.text || '').slice(0, 600)) + '</p></details>' : '') +
      '<div class="row">' + (E.SIMS[r.kind].inc ? '<button class="sm" data-act="simOpen">Mở sự cố thật cho lô này</button>' : '') + '<button class="sm ghost" data-act="simClear">Xoá kết quả</button></div>';
  }
  function simPanel() {
    const ships = S.shipments.filter((x) => x.status !== 'closed');
    if (!ships.length) return '<section class="card simx"><h2>Mô phỏng và dự báo sự cố</h2><p class="meta">Chưa có lô nào đang chạy. Khi có booking, Nhịp sẽ tự tìm điểm yếu của từng lô ở đây.</p></section>';
    if (!SIM.ship || !ships.some((x) => x.id === SIM.ship)) SIM.ship = (pickShip() || ships[0]).id;
    const def = E.SIMS[SIM.kind], amt = SIM.amount != null ? SIM.amount : def.def;
    const weak = weakAll();
    return '<section class="card simx"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Mô phỏng và dự báo sự cố</h2><span class="meta">Chạy trên bản sao, không nhắn ai</span></div>' +
      '<div class="simf"><label>Lô<select id="simShip">' + ships.map((x) => '<option value="' + x.id + '"' + (x.id === SIM.ship ? ' selected' : '') + '>' + h(x.code) + (x.customer ? ' · ' + h(x.customer) : '') + '</option>').join('') + '</select></label>' +
      '<label>Kịch bản<select id="simKind">' + Object.entries(E.SIMS).map(([k, v]) => '<option value="' + k + '"' + (k === SIM.kind ? ' selected' : '') + '>' + h(v.label) + '</option>').join('') + '</select></label>' +
      (def.max > 1 ? '<label>Mức độ: <b id="simAmtL">' + amt + ' ' + def.unit + '</b><input type="range" id="simAmt" min="1" max="' + def.max + '" value="' + amt + '"></label>' : '<label>Mức độ<span class="meta">Người đang ôm nhiều việc nhất của lô nghỉ</span></label>') +
      '<button class="pri" data-act="simRun">Chạy mô phỏng</button></div><div id="simOut">' + simResHtml(SIM.res) + '</div>' +
      '<h3 class="sub3">Điểm yếu từng lô</h3><p class="meta">Nhịp tự thử cả 8 kịch bản với mức thường gặp trên từng lô đang chạy, xếp theo kịch bản nguy hiểm nhất. Bấm một ô để xem chi tiết.</p><div class="weak">' +
      weak.map(({ sh, w }) => '<div class="wk"><div class="row" style="justify-content:space-between"><b>' + h(sh.code) + '</b>' + riskChip(riskOf(sh)) + '</div>' + (w.length ? w.map((x) => '<button class="wkb ' + (x.broke ? 'bad' : x.loss >= 6 * 3600e3 ? 'warn' : 'ok') + '" data-act="simPick" data-id="' + sh.id + '" data-k="' + x.k + '"><span>' + h(x.label) + ' ' + x.amount + ' ' + x.unit + '</span><b>' + (x.broke ? 'vỡ ' + x.broke + ' mốc' : x.loss >= 3600e3 ? 'lùi ' + hrs(x.loss) : 'ổn') + '</b></button>').join('') : '<p class="meta">Các bước đã xong, lô không còn điểm yếu.</p>') + '</div>').join('') + '</div></section>';
  }
  document.addEventListener('input', (e) => { if (e.target.id === 'simAmt') { SIM.amount = +e.target.value; const l = $('simAmtL'); if (l) l.textContent = SIM.amount + ' ' + E.SIMS[SIM.kind].unit; } });
  document.addEventListener('change', (e) => { if (e.target.id === 'simShip') { SIM.ship = e.target.value; SIM.res = null; e.target.blur(); render(); } if (e.target.id === 'simKind') { SIM.kind = e.target.value; SIM.amount = null; SIM.res = null; e.target.blur(); render(); } });
  function incPanel() {
    const list = (S.incidents || []).slice().sort((a, b) => (a.status === 'closed') - (b.status === 'closed') || b.at - a.at).slice(0, 6);
    if (!list.length) return '';
    return '<section class="card" data-tone="wine"><h2>Ứng phó sự cố · xác nhận trong ' + E.ackSlaMin(S) + ' phút</h2><p class="hint">Mỗi sự cố cần người được giao xác nhận tiếp nhận. Quá ' + E.ackSlaMin(S) + ' phút chưa ai xác nhận, Nhịp tự leo thang: báo trưởng nhóm và nhắc lại người được giao. Trên Zalo nhắn "nhận SC-001 đang làm gì".</p>' +
      list.map((inc) => { const ph = E.incPhase(S, inc), sh = S.shipments.find((x) => x.id === inc.shipmentId); return '<div class="incx' + (inc.status === 'closed' ? ' closed' : '') + '"><div class="row" style="justify-content:space-between"><div><b>' + h(inc.code) + ' · ' + h(inc.label) + '</b><span class="meta"> · ' + (sh ? 'lô ' + h(sh.code) + ' · ' : '') + 'mức ' + h(inc.sev) + ' · báo ' + U.stamp(inc.at) + (inc.by ? ' bởi ' + h(inc.by) : '') + '</span></div><div class="row">' + (inc.escalated && !inc.ack ? '<span class="pill late">Đã leo thang</span>' : '') + (inc.ack ? '<span class="pill done">Xác nhận: ' + h(inc.ack.by) + ' ' + U.hm(inc.ack.at) + '</span>' : inc.status !== 'closed' ? '<span class="pill soon">Chờ xác nhận · ' + h(U.dur(now() - inc.at).replace(/^(còn|quá) /, '')) + '</span>' : '') + '</div></div>' +
        '<ol class="fsm">' + E.INC_STEPS.map((s, i) => '<li class="' + (i < ph ? 'done' : i === ph ? 'cur' : '') + '"><span>' + String(i + 1).padStart(2, '0') + '</span>' + s + '</li>').join('') + '</ol>' +
        (!inc.ack && inc.status !== 'closed' ? '<div class="row"><input id="ack-' + inc.id + '" placeholder="Ghi chú xác nhận, ví dụ: đã gọi depot đổi cont" style="flex:1;min-width:200px" aria-label="Ghi chú xác nhận"><button class="pri sm" data-act="ackInc" data-id="' + inc.id + '">Xác nhận tiếp nhận</button></div>' : '') +
        '<details><summary>Dòng thời gian (' + inc.timeline.length + ')</summary><div class="tl">' + inc.timeline.slice().reverse().map((e) => '<div><time>' + U.stamp(e.at) + '</time>' + h(e.text) + '</div>').join('') + '</div></details></div>'; }).join('') + '</section>';
  }

  // ---------- Hồ sơ lô 360 ----------
  let vTab = 'voyage';
  const WX = {}; // thời tiết theo lô: { at, pts: [{hs, gust, err}] }
  const pickShip = () => S.shipments.find((s) => s.id === taskShip) || (typeof focusedShip === 'function' ? focusedShip() : S.shipments[0]);
  const LV = { SAFE: ['An toàn', 'ok'], WATCH: ['Theo dõi', 'warn'], ALERT: ['Cảnh báo', 'bad'], NO_DATA: ['Ngoài lưới biển', 'muted'], ERR: ['Lỗi nguồn', 'muted'], WAIT: ['Chưa quét', 'muted'] };
  VIEWS.voyage = () => {
    const sh = pickShip();
    if (!sh) return '<div><h1>Hồ sơ lô 360</h1></div><section class="card"><div class="empty">Chưa có lô nào. Vào Giao việc hoặc Tài liệu demo để nạp booking.</div></section>';
    const r = E.route(S, sh), tabs = [['voyage', 'Hải trình và thời tiết'], ['3d', 'Mô hình 3D'], ['explain', 'Giải trình và phát lại'], ['dd', 'DEM/DET và L/C'], ['mail', 'Soạn tin 4 bên']];
    const head = '<section class="card lohead" data-tone="navy"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">Lô ' + h(sh.code) + (sh.customer ? ' · ' + h(sh.customer) : '') + '</h2><div class="meta">' + [sh.booking && 'booking ' + sh.booking, sh.vessel && 'tàu ' + sh.vessel, (sh.containers || [sh.container]).filter(Boolean).join(', ')].filter(Boolean).map(h).join(' · ') + '</div></div><div class="row">' + riskChip(riskOf(sh)) + (r.error ? '' : '<span class="pill ' + (r.stage === 'đang trên biển' ? 'soon' : r.stage === 'đã tới cảng đến' ? 'done' : 'todo') + '">' + h(r.stage) + '</span>') + '</div></div>' +
      (r.error ? '<p class="bad">' + h(r.error) + '</p>' : '<div class="vsum"><div><span>Cảng đi</span><b>' + h(r.pts[0].name) + '</b></div><div><span>Cảng đến</span><b>' + h(r.pts[r.pts.length - 1].name) + '</b></div><div><span>Quãng đường</span><b>' + r.nm.toLocaleString('vi-VN') + ' hải lý</b></div><div><span>ETD</span><b>' + U.when(sh.cutoffs.etd) + '</b></div><div><span>ETA' + (r.etaEstimated ? ' ước tính' : '') + '</span><b>' + (r.eta ? U.when(r.eta) : 'chưa có') + '</b></div><div><span>Hành trình</span><b>' + Math.round(r.frac * 100) + '%</b></div></div>') + '</section>';
    const nav = '<div class="tabs vtabs" role="tablist">' + tabs.map(([k, l]) => '<button role="tab" aria-selected="' + (vTab === k) + '" class="' + (vTab === k ? 'on' : '') + '" data-act="vTab" data-k="' + k + '">' + l + '</button>').join('') + '</div>';
    let body = '';
    if (vTab === 'voyage') body = voyageTab(sh, r);
    if (vTab === '3d') body = '<section class="card"><h2>Mô hình 3D của lô ' + h(sh.code) + '</h2><p class="hint">Container của lô đứng ở đúng chặng theo tiến độ việc thật: depot, kho khách, bãi cảng, trên tàu. Kéo để xoay, cuộn để phóng to, bấm cảnh có sẵn để đổi góc nhìn. Mô hình minh hoạ, không phải bản đồ cảng thật.</p>' + keepSlot('scene', sh.id + '|' + (v3Stage != null ? 'p' + v3Stage : stageOf(sh)) + '|' + (document.documentElement.dataset.theme)) + '<div class="row" style="margin-top:10px"><button class="pri sm" data-act="v3Play">' + (v3Timer ? 'Dừng' : 'Phát các công đoạn') + '</button><span class="meta" id="v3Note">' + (v3Stage != null ? 'Đang phát: ' + ['Lấy cont rỗng ở depot', 'Đóng hàng tại kho khách', 'Hạ bãi cảng, chờ xếp tàu', 'Đã lên tàu'][v3Stage] : 'Xem container đi từ depot, kho khách, bãi cảng tới lên tàu') + '</span></div></section>';
    if (vTab === 'explain') body = explainTab(sh);
    if (vTab === 'dd') body = ddTab(sh);
    if (vTab === 'mail') body = mailTab(sh);
    return '<div><h1>Hồ sơ lô 360</h1><p class="sub">Toàn bộ một lô trên một trang: hải trình, thời tiết thật trên tuyến, mô hình 3D, vì sao Nhịp quyết định như vậy, chuỗi hành động của agent, chi phí lưu cont, hạn L/C và tin soạn sẵn cho 4 bên. Chọn lô ở thanh trên cùng.</p></div>' + head + nav + body;
  };
  function voyageTab(sh, r) {
    if (r.error) return '<section class="card"><div class="empty">' + h(r.error) + '</div></section>';
    const w = WX[sh.id], stale = w && now() - w.at > 3 * 3600e3;
    const rows = r.pts.map((p, i) => { const x = w && w.pts[i]; const lv = !w ? 'WAIT' : x.err ? 'ERR' : E.seaLevel(S, x.hs, x.gust); const [lab, cls] = LV[lv]; return '<tr><td><b>' + (i + 1) + '. ' + h(p.name) + '</b><div class="meta">' + (p.kind === 'pol' ? 'cảng đi' : p.kind === 'pod' ? 'cảng đến' : 'điểm trên tuyến') + ' · ' + p.nm.toLocaleString('vi-VN') + ' hải lý</div></td><td>' + (p.eta ? U.when(p.eta) : '') + '</td><td class="num">' + (x && x.hs != null ? x.hs.toFixed(1) + ' m' : '') + '</td><td class="num">' + (x && x.gust != null ? Math.round(x.gust) + ' km/h' : '') + '</td><td><span class="lvl ' + cls + '">' + lab + '</span></td></tr>'; }).join('');
    const worst = w ? r.pts.map((p, i) => [p, w.pts[i]]).filter(([, x]) => !x.err).sort((a, b) => ((b[1].hs || 0) - (a[1].hs || 0)))[0] : null;
    return '<div class="vstack"><section class="card mapcard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Hải trình tham khảo</h2><div class="row"><button class="pri sm" data-act="voyPlay">Mô phỏng hành trình</button><button class="sm" data-act="mapFit">Căn khung</button><button class="sm" data-act="mapLayer">Đổi nền bản đồ</button></div></div>' + keepSlot('map', sh.id + '|' + r.pts.length) + '<div class="voyctl"><input type="range" id="voyS" min="0" max="100" value="' + Math.round(r.frac * 100) + '" aria-label="Kéo để xem vị trí tàu theo thời gian"><span id="voyT" class="meta">Kéo thanh hoặc bấm Mô phỏng hành trình để xem tàu đi qua từng điểm và thời tiết tại đó.</span></div><p class="hint">Tuyến đi qua các điểm hành lang hàng hải quen thuộc, chỉ để theo dõi thời tiết và tiến độ, không thay hải đồ dẫn đường. Vị trí tàu tính theo thời gian giữa ETD và ETA.</p></section>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Thời tiết biển 48 giờ tới</h2><button class="pri sm" data-act="wxScan" data-id="' + sh.id + '">' + (w ? 'Quét lại' : 'Quét thời tiết') + '</button></div><p class="hint">Độ cao sóng có ý nghĩa (Hs) lấy từ Open-Meteo Marine, gió giật từ Open-Meteo Forecast, giá trị lớn nhất trong 48 giờ tới. Theo dõi từ ' + (S.settings.waveWatch || 2) + ' m hoặc gió giật ' + (S.settings.gustWatch || 50) + ' km/h, cảnh báo từ ' + (S.settings.waveAlert || 3) + ' m hoặc ' + (S.settings.gustAlert || 75) + ' km/h. Nguồn lỗi thì Nhịp ghi Lỗi nguồn, không bao giờ báo an toàn giả.' + (w ? ' Quét lúc ' + U.stamp(w.at) + (stale ? ', <b>đã cũ hơn 3 giờ</b>' : '') + '.' : '') + '</p>' +
      (worst && worst[1].hs != null ? '<div class="wxbrief ' + LV[E.seaLevel(S, worst[1].hs, worst[1].gust)][1] + '">Sóng lớn nhất trên tuyến: <b>' + worst[1].hs.toFixed(1) + ' m</b> tại ' + h(worst[0].name) + '. ' + (E.seaLevel(S, worst[1].hs, worst[1].gust) === 'SAFE' ? 'Tuyến êm, không ảnh hưởng ETA.' : 'Tàu có thể giảm tốc, Sales nên báo khách khả năng ETA lùi.') + '</div>' : '') +
      '<div style="overflow:auto"><table class="wxt"><thead><tr><th>Điểm</th><th>Dự kiến qua</th><th>Hs lớn nhất</th><th>Gió giật</th><th>Mức</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="meta">Nguồn: Open-Meteo (CC BY 4.0). Bản đồ: OpenStreetMap, Esri.</p></section></div>';
  }
  async function wxScan(sh) {
    const r = E.route(S, sh); if (r.error) return;
    const lat = r.pts.map((p) => p.lat.toFixed(3)).join(','), lon = r.pts.map((p) => p.lon.toFixed(3)).join(',');
    const get = async (u) => { const res = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!res.ok) throw new Error('HTTP ' + res.status); const j = await res.json(); return Array.isArray(j) ? j : [j]; };
    const max48 = (arr) => { const v = (arr || []).slice(0, 48).filter((x) => x != null); return v.length ? Math.max(...v) : null; };
    let marine = null, wind = null, errM = null, errW = null;
    try { marine = await get('https://marine-api.open-meteo.com/v1/marine?latitude=' + lat + '&longitude=' + lon + '&hourly=wave_height&forecast_days=3&timezone=auto'); } catch (e) { errM = e.message; }
    try { wind = await get('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&hourly=wind_gusts_10m&forecast_days=3&timezone=auto'); } catch (e) { errW = e.message; }
    WX[sh.id] = { at: now(), pts: r.pts.map((p, i) => { const hs = marine && marine[i] && marine[i].hourly ? max48(marine[i].hourly.wave_height) : null; const gust = wind && wind[i] && wind[i].hourly ? max48(wind[i].hourly.wind_gusts_10m) : null; return { hs, gust, err: errM && errW ? errM : null }; }), err: errM || errW };
    if (errM && errW) banner('Chưa lấy được thời tiết (' + errM + '). Nhịp ghi Lỗi nguồn cho từng điểm, không báo an toàn giả.', 'err');
    else banner('Đã quét thời tiết ' + r.pts.length + ' điểm trên tuyến lô ' + sh.code, 'ok');
  }
  // bản đồ Leaflet
  let mapRef = null, mapLayerIx = 0;
  MOUNT.map = (slot) => {
    const sh = pickShip(), r = sh && E.route(S, sh); if (!r || r.error) return;
    const el = document.createElement('div'); el.className = 'vmap'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Bản đồ hải trình lô ' + sh.code);
    slot.replaceWith(el);
    if (!window.L) { el.innerHTML = '<div class="empty">Chưa tải được thư viện bản đồ.</div>'; return; }
    const map = L.map(el, { worldCopyJump: true, zoomControl: true, attributionControl: true, scrollWheelZoom: false });
    const esri = (name, lab) => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/' + name + '/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles © Esri' + (lab ? ', ' + lab : ''), maxZoom: 10 });
    const layers = [esri('Canvas/World_Dark_Gray_Base', 'HERE, Garmin, OpenStreetMap'), esri('Ocean/World_Ocean_Base', 'GEBCO, NOAA'), esri('World_Imagery', 'Maxar')];
    layers[mapLayerIx % layers.length].addTo(map);
    // tuyến qua kinh tuyến 180: nối điểm sao cho không vòng ngược quả đất
    let prev = null; const ll = r.pts.map((p) => { let lon = p.lon; if (prev != null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; } prev = lon; return [p.lat, lon]; });
    const css = getComputedStyle(document.documentElement);
    const done = Math.max(1, Math.round(r.frac * (ll.length - 1)));
    L.polyline(ll, { color: css.getPropertyValue('--route').trim() || '#e0a63a', weight: 3, dashArray: '6 8', opacity: .9 }).addTo(map);
    if (r.frac > 0) L.polyline(ll.slice(0, done + 1), { color: css.getPropertyValue('--route-done').trim() || '#3ecf9a', weight: 4 }).addTo(map);
    r.pts.forEach((p, i) => L.circleMarker(ll[i], { radius: p.kind === 'wp' ? 4 : 7, color: p.kind === 'wp' ? '#8aa0c8' : '#ffffff', weight: 2, fillColor: p.kind === 'pol' ? '#3ecf9a' : p.kind === 'pod' ? '#e0a63a' : '#22396a', fillOpacity: 1 }).addTo(map).bindTooltip(h(p.name) + (p.eta ? '<br>dự kiến ' + U.when(p.eta) : ''), { direction: 'top' }));
    let plon = r.pos.lon; while (plon - ll[0][1] > 180) plon -= 360; while (plon - ll[0][1] < -180) plon += 360;
    const ship = L.marker([r.pos.lat, plon], { icon: L.divIcon({ className: 'shipico', html: '<span></span>', iconSize: [22, 22] }), keyboard: false }).addTo(map).bindTooltip('Tàu ' + h(sh.vessel || '') + ': ' + h(r.pos.name || 'tại cảng đi'), { direction: 'right' });
    map.fitBounds(L.latLngBounds(ll).pad(0.12));
    mapRef = { map, ll, layers, ship, r, sh };
    KEEP.map = { el, sig: slot.dataset.sig, onShow: () => setTimeout(() => map.invalidateSize(), 30), destroy: () => { map.remove(); mapRef = null; } };
    setTimeout(() => map.invalidateSize(), 60);
    void ship;
  };
  let voyTimer = null;
  function voyAt(f) {
    if (!mapRef) return; const { ll, ship, r } = mapRef;
    const seg = []; let tot = 0; for (let i = 1; i < ll.length; i++) { const d = Math.hypot(ll[i][0] - ll[i - 1][0], ll[i][1] - ll[i - 1][1]); seg.push(d); tot += d; }
    let tg = tot * f, i = 0; while (i < seg.length - 1 && tg > seg[i]) { tg -= seg[i]; i++; }
    const k = seg[i] ? Math.min(1, tg / seg[i]) : 0, lat = ll[i][0] + (ll[i + 1][0] - ll[i][0]) * k, lon = ll[i][1] + (ll[i + 1][1] - ll[i][1]) * k;
    ship.setLatLng([lat, lon]);
    const t0 = r.pts[0].eta, t = t0 && r.eta ? t0 + (r.eta - t0) * f : null, ni = Math.min(r.pts.length - 1, i + (k > 0.5 ? 1 : 0)), near = r.pts[ni];
    const w = WX[mapRef.sh.id], x = w && w.pts[ni];
    const lv = x && x.hs != null ? LV[E.seaLevel(S, x.hs, x.gust)] : null;
    const el = $('voyT'); if (el) el.innerHTML = '<b>' + Math.round(f * 100) + '%</b> ' + (t ? U.when(t) : '') + ', gần ' + h(near.name) + (lv ? ', sóng ' + x.hs.toFixed(1) + ' m (' + lv[0] + ')' : (w ? '' : ', bấm Quét thời tiết để xem sóng gió dọc tuyến'));
    const sl = $('voyS'); if (sl && +sl.value !== Math.round(f * 100)) sl.value = Math.round(f * 100);
  }
  function paintVoy() { const b = document.querySelector('[data-act=voyPlay]'); if (b) b.textContent = voyTimer ? 'Dừng' : 'Mô phỏng hành trình'; }
  document.addEventListener('input', (e) => { if (e.target.id === 'voyS') { if (voyTimer) { clearInterval(voyTimer); voyTimer = null; paintVoy(); } voyAt(+e.target.value / 100); } });
  // mô hình 3D
  const stageOf = (sh) => { const ts = S.tasks.filter((t) => t.shipmentId === sh.id); const g = (k) => (ts.find((t) => t.guide === k) || {}).status === 'done'; if (sh.cutoffs.etd && now() > sh.cutoffs.etd) return 3; if (g('gatein')) return 2; if (g('truck')) return 1; return 0; };
  let v3Stage = null, v3Timer = null;
  MOUNT.scene = (slot) => {
    const sh = pickShip(); if (!sh) return;
    const el = document.createElement('div'); el.className = 'v3d';
    slot.replaceWith(el);
    const go = () => { const ctl = window.NhipScene.mount(el, { stage: v3Stage != null ? v3Stage : stageOf(sh), conts: (sh.containers || [sh.container]).filter(Boolean), code: sh.code, vessel: sh.vessel || 'TÀU', dark: document.documentElement.dataset.theme === 'dark', risk: riskOf(sh).level }); KEEP.scene = { el, sig: slot.dataset.sig, destroy: () => ctl && ctl.destroy(), onShow: () => ctl && ctl.resize() }; };
    if (window.NhipScene && window.THREE) go();
    else { el.innerHTML = '<div class="empty">Đang dựng mô hình 3D</div>'; const s1 = document.createElement('script'); s1.src = '/vendor/three.min.js'; s1.onload = () => { const s2 = document.createElement('script'); s2.src = '/scene3d.js'; s2.onload = () => { el.innerHTML = ''; go(); }; s2.onerror = () => { el.innerHTML = '<div class="empty">Chưa tải được mô hình 3D.</div>'; }; document.head.appendChild(s2); }; s1.onerror = () => { el.innerHTML = '<div class="empty">Chưa tải được thư viện 3D.</div>'; }; document.head.appendChild(s1); }
  };
  function explainTab(sh) {
    const x = E.explain(S, sh), steps = E.replay(S, sh);
    const VC = { OK: 'ok', KỊP: 'ok', SÁT: 'warn', TRỄ: 'bad', 'XẾP THEO DƯ ÍT NHẤT': 'info', 'QUY TẮC': 'info' };
    replayN = Math.min(replayN, steps.length);
    return '<div class="vgrid"><section class="card"><h2>Vì sao Nhịp quyết định như vậy</h2><h3 class="sub3">Quy tắc tính bằng code, không để AI tự tính</h3><div class="rules">' + x.rules.map((r) => '<div class="rule"><div class="row" style="justify-content:space-between"><b>' + h(r.name) + '</b><span class="lvl ' + (VC[r.verdict] || (r.verdict === 'CAO' ? 'bad' : r.verdict === 'TRUNG BÌNH' ? 'warn' : 'ok')) + '">' + h(r.verdict) + '</span></div><code>' + h(r.formula) + '</code><div class="meta">Kết quả: ' + h(r.value) + '</div></div>').join('') + '</div><h3 class="sub3">Phần AI làm</h3><ul>' + x.ai.map((a) => '<li><b>' + h(a.name) + ':</b> ' + h(a.text) + '</li>').join('') + '</ul><h3 class="sub3">Giới hạn cần biết</h3><ul class="meta">' + x.caveats.map((c) => '<li>' + h(c) + '</li>').join('') + '</ul></section>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Phát lại chuỗi hành động</h2><div class="row"><button class="pri sm" data-act="replayPlay">' + (replayTimer ? 'Dừng' : 'Tự chạy') + '</button><button class="sm" data-act="replayStep">Bước tiếp</button><button class="sm ghost" data-act="replayReset">Từ đầu</button></div></div><p class="hint">Mọi việc Nhịp tự làm cho lô này, theo đúng thứ tự thời gian, lấy từ nhật ký thật. Màu: xanh là đọc dữ liệu, vàng là quy tắc và dự báo, tím là gọi công cụ (nhắn, giao, bàn giao), đỏ rượu là chỗ con người duyệt.</p><div class="replay">' + (steps.length ? steps.map((s, i) => '<div class="rp ' + s.cls + (i < replayN ? ' on' : '') + (i === replayN - 1 ? ' cur' : '') + '"><span class="rp-n">' + String(i + 1).padStart(2, '0') + '</span><div><div class="rp-h"><b>' + h(s.tag) + '</b><time>' + U.stamp(s.at) + '</time></div><div>' + h(s.text) + '</div></div></div>').join('') : '<div class="empty">Chưa có hành động nào cho lô này.</div>') + '</div><p class="meta">' + replayN + '/' + steps.length + ' bước</p></section></div>';
  }
  let replayN = 9999, replayTimer = null;
  function ddTab(sh) {
    const d = sh.dd || {}, r = E.ddCalc(S, sh), val = (x) => (x == null ? '' : x), dt = (ms) => (ms ? toLocal(ms) : '');
    const meter = (used, free, lab, started) => { const pct = free ? Math.min(100, Math.round(used / free * 100)) : 0; return '<div class="ddm ' + (used > free ? 'bad' : free - used <= 1 ? 'warn' : 'ok') + '"><div class="row" style="justify-content:space-between"><b>' + lab + '</b><span>' + (started ? used + '/' + free + ' ngày miễn phí' : 'chưa bắt đầu tính') + '</span></div><div class="mbar"><i style="transform:scaleX(' + (pct / 100) + ')"></i></div></div>'; };
    return '<div class="vgrid"><section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Lá chắn phí lưu cont</h2><span class="lvl ' + LV[r.lv][1] + '">' + LV[r.lv][0] + '</span></div><p class="hint">Hàng xuất: DET tính từ lúc lấy cont rỗng (' + (sh.emptyOut ? U.when(sh.emptyOut) : 'chưa lấy') + ') tới khi hạ bãi cảng; DEM tính từ lúc hạ bãi (' + (sh.gateIn ? U.when(sh.gateIn) : 'chưa hạ') + ') tới khi tàu chạy. Chưa hạ bãi thì Nhịp tính tới CY cut-off.</p>' +
      meter(r.detPlan, r.freeDet, 'DET (cont ngoài cảng)', r.started) + meter(r.demPlan, r.freeDem, 'DEM (cont trong cảng)', !!(sh.gateIn || sh.cutoffs.cy)) +
      (r.rateSet ? '<p>Phí lưu cont ước tính: <b>' + U.money(r.cost) + '</b> <span class="meta">(theo đơn giá bạn nhập, không phải báo giá)</span></p>' : '<p class="meta">Nhập đơn giá mỗi ngày theo hợp đồng với hãng tàu để Nhịp ước tính phí khi quá hạn.</p>') +
      (r.items.length ? '<ul class="alerts">' + r.items.map((it) => '<li class="' + (it.lv === 'ALERT' ? 'bad' : 'warn') + '">' + h(it.text) + '</li>').join('') + '</ul>' : '<p class="ok">Chưa có rủi ro lưu cont hay L/C.</p>') + '</section>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Số liệu theo hợp đồng</h2>' + (d.auto ? '<span class="lvl ok">Nhịp tự điền từ văn bản</span>' : '<span class="lvl muted">' + (sh.dd ? 'Bạn nhập' : 'Đang dùng mặc định') + '</span>') + '</div>' +
      '<div class="ddauto"><b>Tự điền từ văn bản</b><p class="meta">Tải booking, hợp đồng vận chuyển hoặc L/C (PDF, Word, TXT), hoặc dán nội dung. Nhịp tìm free time, đơn giá DEM/DET, hạn giao hàng và ngày hết hạn L/C; có Gemini thì đọc kỹ hơn. Mỗi số đều ghi câu gốc để bạn đối chiếu.</p><div class="row"><label class="btn sm">Chọn tệp<input type="file" id="ddFile" accept=".pdf,.docx,.txt,.md,.eml" hidden></label><button class="sm" data-act="ddPaste" data-id="' + sh.id + '">Dán nội dung</button></div><textarea id="ddText" rows="4" placeholder="Ví dụ: Free time 7 days combined DEM/DET. Latest date of shipment 10/01/2027. Expiry 25/01/2027." hidden></textarea></div>' +
      (d.src && Object.keys(d.src).length ? '<details open class="ddsrc"><summary>Câu gốc Nhịp đã đọc (' + Object.keys(d.src).length + ')</summary><ul>' + Object.entries(d.src).map(([k2, v2]) => '<li><b>' + ({ freeDet: 'DET miễn phí', freeDem: 'DEM miễn phí', rateDet: 'Đơn giá DET', rateDem: 'Đơn giá DEM', lcShipBy: 'Hạn giao hàng L/C', lcExpiry: 'L/C hết hạn' }[k2] || h(k2)) + ':</b> ' + h(v2) + '</li>').join('') + '</ul></details>' : '') +
      '<div class="form ddf"><label>DET miễn phí (ngày)<input id="ddFreeDet" inputmode="numeric" value="' + val(d.freeDet != null ? d.freeDet : r.freeDet) + '"></label><label>DEM miễn phí (ngày)<input id="ddFreeDem" inputmode="numeric" value="' + val(d.freeDem != null ? d.freeDem : r.freeDem) + '"></label><label>Đơn giá DET mỗi ngày (đ)<input id="ddRateDet" inputmode="numeric" value="' + val(d.rateDet) + '" placeholder="theo hợp đồng"></label><label>Đơn giá DEM mỗi ngày (đ)<input id="ddRateDem" inputmode="numeric" value="' + val(d.rateDem) + '" placeholder="theo hợp đồng"></label><label>Hạn giao hàng muộn nhất trên L/C<input id="ddShipBy" type="datetime-local" value="' + dt(d.lcShipBy) + '"></label><label>Ngày L/C hết hiệu lực<input id="ddExpiry" type="datetime-local" value="' + dt(d.lcExpiry) + '"></label></div><div class="row"><button class="pri" data-act="ddSave" data-id="' + sh.id + '">Lưu và tính lại</button></div><p class="hint">Có rủi ro, Nhịp tự nhắn trưởng nhóm và Kế toán một lần cho mỗi cảnh báo.</p></section></div>';
  }
  async function ddRead(id, text) { return run({ cmd: 'ddExtract', shipmentId: id, text }, (x) => 'Nhịp đã tự điền ' + x.found + ' thông tin' + (x.by === 'gemini' ? ' (Gemini đọc kỹ)' : '') + '. Kiểm lại câu gốc bên dưới.'); }
  document.addEventListener('change', async (e) => { if (e.target.id === 'ddFile' && e.target.files[0]) { const f = e.target.files[0], sh = pickShip(); if (!sh) return; try { banner('Đang đọc ' + f.name, 'ok'); const txt = await fileToText(f); await ddRead(sh.id, txt); } catch (err) { banner('Không đọc được ' + f.name + ': ' + err.message, 'err'); } e.target.value = ''; } });
  let mailTo = 0;
  function mailTab(sh) {
    const ds = E.drafts(S, sh), d = ds[mailTo] || ds[0];
    return '<section class="card"><h2>Soạn tin 4 bên</h2><p class="hint">Nhịp soạn sẵn bằng dữ liệu thật của lô. Bạn đọc lại, chép và gửi. Nhịp không tự gửi tin ra ngoài công ty.</p><div class="tabs">' + ds.map((x, i) => '<button class="' + (i === mailTo ? 'on' : '') + '" data-act="mailTo" data-i="' + i + '">' + h(x.to) + '</button>').join('') + '</div>' +
      '<div class="mail"><div class="mail-h"><span>Tiêu đề</span><b id="mailSub">' + h(d.subject) + '</b></div><pre id="mailBody">' + h(d.body) + '</pre><div class="row"><button class="pri" data-act="copyText" data-text="' + h(d.subject + '\n\n' + d.body) + '">Chép tiêu đề và nội dung</button><a class="btn" href="mailto:?subject=' + encodeURIComponent(d.subject) + '&body=' + encodeURIComponent(d.body) + '">Mở trong ứng dụng email</a></div></div></section>';
  }

  // ---------- Kiểm chứng và kiểm thử ----------
  let TESTS = null;
  const trustHtml = () => {
    const st = (k) => ST[k] || {}, w = VINFO || {};
    const ob = S.outbox || [], q = ob.filter((o) => o.status === 'queued').length, f = ob.filter((o) => o.status === 'failed').length;
    const tick = w.lastTick ? Math.round((Date.now() - w.lastTick) / 60000) : null;
    const anyWx = Object.values(WX)[0];
    const src = [
      ['Máy chủ và lưu dữ liệu', 'Vercel + Upstash Redis', w.store === 'redis' ? 'ok' : VINFO ? 'bad' : 'muted', w.store === 'redis' ? 'Đang lưu trên Upstash' : VINFO ? 'Chưa gắn Upstash' : 'Đang kiểm tra', 'Dữ liệu của đội', 'Gói miễn phí: 250 MB, 500 nghìn lệnh mỗi tháng'],
      ['Zalo Bot', 'bot-api.zaloplatforms.com', st('zalo').ok ? 'ok' : 'bad', st('zalo').ok ? 'Kết nối ổn' + (w.webhook ? ', đã nối webhook' : '') : 'Lỗi hoặc chưa có token', 'Điều khoản Zalo Bot', q + ' tin chờ gửi, ' + f + ' tin lỗi'],
      ['Gemini', 'generativelanguage.googleapis.com', st('gemini').ok ? 'ok' : 'warn', st('gemini').ok ? 'Đang dùng ' + (st('gemini').model || '') : 'Tạm dùng quy tắc', 'Google AI Studio', 'Hết lượt thì Nhịp trả lời bằng dữ liệu, không im lặng'],
      ['Email', 'Google Apps Script', st('email').ok ? 'ok' : 'warn', st('email').ok ? 'Gửi được' : 'Chưa cài hoặc lỗi', 'Gmail của bạn', 'Khoảng 100 email mỗi ngày với Gmail thường'],
      ['Lịch chạy', 'cron-job.org gọi /api/tick', tick != null && tick <= 3 ? 'ok' : 'warn', tick == null ? 'Chưa chạy lần nào' : 'Chạy ' + tick + ' phút trước', 'Không cần tài khoản trả phí', 'Mỗi phút một lần'],
      ['Thời tiết biển', 'Open-Meteo Marine + Forecast', anyWx ? (anyWx.err ? 'warn' : 'ok') : 'muted', anyWx ? (anyWx.err ? 'Một phần lỗi: ' + anyWx.err : 'Quét lúc ' + U.stamp(anyWx.at)) : 'Chưa quét', 'CC BY 4.0, dùng phi thương mại', 'Không cần key'],
      ['Bản đồ', 'Esri (World Dark Gray, Ocean, Imagery)', window.L ? 'ok' : 'warn', window.L ? 'Thư viện bản đồ sẵn sàng' : 'Chưa tải', 'Ghi nguồn trên bản đồ', 'Chỉ để tham khảo']
    ];
    const LVc = { ok: 'An toàn', warn: 'Theo dõi', bad: 'Lỗi', muted: 'Chưa có' };
    if (!VINFO && typeof askVInfo === 'function') askVInfo();
    return '<h2 class="secth">Kiểm chứng và kiểm thử</h2><p class="sub">Nguồn dữ liệu nào đang chạy, kịch bản thử ngoại lệ, và bộ kiểm thử logic chạy ngay trên web bằng bản sao dữ liệu (không gửi tin thật).</p>' +
      '<section class="card"><h2>Sức khoẻ nguồn dữ liệu</h2><div style="overflow:auto"><table><thead><tr><th>Nguồn</th><th>Địa chỉ</th><th>Trạng thái</th><th>Giấy phép</th><th>Giới hạn</th></tr></thead><tbody>' + src.map((r) => '<tr><td><b>' + h(r[0]) + '</b></td><td><code>' + h(r[1]) + '</code></td><td><span class="lvl ' + r[2] + '">' + LVc[r[2]] + '</span><div class="meta">' + h(r[3]) + '</div></td><td>' + h(r[4]) + '</td><td class="meta">' + h(r[5]) + '</td></tr>').join('') + '</tbody></table></div></section>' +
      '<section class="card" data-tone="amber"><h2>Kịch bản thử ngoại lệ</h2><p class="hint">Mỗi nút đi qua đúng đường xử lý như tin Zalo thật, nhật ký ghi là mô phỏng.</p><div class="scen">' + scen('incident', 'OPS báo cont móp', 'Nhịp mở sự cố, phân công 3 bước, chờ xác nhận') + scen('nofile', 'Báo xong VGM mà không kèm file', 'Nhịp chưa ghi bản nộp, gửi link tải file') + scen('sla', 'Tua giờ quá hạn xác nhận', 'Sự cố chưa ai nhận sẽ tự leo thang lên trưởng nhóm') + scen('agent', 'Hỏi Nhịp một câu tự do', 'Gemini chọn công cụ; hết lượt thì trả lời bằng dữ liệu') + '</div></section>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Kiểm thử logic T01 tới T12</h2><button class="pri" data-act="runTests">Chạy 12 kiểm thử</button></div>' + (TESTS ? '<p class="' + (TESTS.every((t) => t.pass) ? 'ok' : 'bad') + '"><b>' + TESTS.filter((t) => t.pass).length + '/' + TESTS.length + ' đạt</b> · chạy lúc ' + U.hm(TESTS.at) + '</p><div style="overflow:auto"><table class="tt"><thead><tr><th>Mã</th><th>Nội dung kiểm thử</th><th>Đầu vào</th><th>Kỳ vọng</th><th>Thực tế</th><th>Kết quả</th></tr></thead><tbody>' + TESTS.map((t) => '<tr><td class="code">' + t.id + '</td><td><b>' + h(t.name) + '</b><div class="meta">' + h(t.group) + '</div></td><td class="meta">' + h(t.input) + '</td><td>' + h(t.expected) + '</td><td>' + h(t.actual) + '</td><td><span class="lvl ' + (t.pass ? 'ok' : 'bad') + '">' + (t.pass ? 'ĐẠT' : 'CHƯA ĐẠT') + '</span></td></tr>').join('') + '</tbody></table></div>' : '<p class="meta">Bấm để chạy. Mỗi kiểm thử dùng bản sao dữ liệu hiện tại nên không ảnh hưởng việc thật.</p>') + '</section>';
  };
  const scen = (k, t, d) => '<button class="scenb" data-act="scen" data-k="' + k + '"><b>' + t + '</b><span>' + d + '</span></button>';

  // ---------- Demo 3 màn ----------
  function demoHtml() {
    const step = (k, t, d) => '<button class="scenb" data-act="demoStep" data-k="' + k + '"><b>' + t + '</b><span>' + d + '</span></button>';
    return '<div class="demo3"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Demo 3 màn</h2><button data-act="closeModal" class="sm">Đóng</button></div><p class="hint">Ba kịch bản bấm một lần để trình bày. Mỗi bước chạy thật trên dữ liệu của Nhịp.</p>' +
      '<h3 class="sub3">Màn 1 · Agent tự chạy từ một booking</h3><div class="scen">' + step('m1load', 'Nạp booking mẫu', 'Nhịp đọc booking, lập 10 bước, chia việc theo vai trò') + step('m1voy', 'Mở hồ sơ lô 360', 'Hải trình, thời tiết thật, mô hình 3D') + step('m1trust', 'Kiểm chứng nguồn dữ liệu', 'Bảng nguồn và 12 kiểm thử đạt') + '</div>' +
      '<h3 class="sub3">Màn 2 · Sự cố và Zalo</h3><div class="scen">' + step('incident', 'OPS báo cont móp', 'Nhịp mở sự cố, phân công, nhắn từng người') + step('m2inc', 'Xem ứng phó sự cố', 'Thanh 6 bước, xác nhận tiếp nhận') + step('m2replay', 'Phát lại chuỗi hành động', 'Tua lại từng bước agent đã làm') + '</div>' +
      '<h3 class="sub3">Màn 3 · Ngoại lệ và phục hồi</h3><div class="scen">' + step('nofile', 'Nộp VGM thiếu file', 'Nhịp từ chối ghi bản nộp, gửi link tải file') + step('sla', 'Quá hạn xác nhận', 'Tua 45 phút, sự cố tự leo thang') + step('m3tests', 'Chạy 12 kiểm thử', 'Kỳ vọng và thực tế ngay trên web') + '</div></div>';
  }
  async function scenario(k) {
    const sh = pickShip(), ops = E.pickForRole(S, 'ops') || E.manager(S);
    if (k === 'incident') { if (!sh) { banner('Nạp booking trước (Màn 1)', 'err'); return; } const c = (sh.containers || [sh.container]).filter(Boolean)[0] || ''; const r = await run({ cmd: 'simulate', person: ops.id, text: 'anh ơi cont ' + c + ' bị móp góc phải, em đang ở depot' }, 'Đã mô phỏng ' + ops.name + ' báo cont móp'); if (r.ok) { location.hash = 'incidents'; } return; }
    if (k === 'nofile') { const t = sh && S.tasks.find((x) => x.shipmentId === sh.id && x.guide === 'vgm' && !['done', 'cancelled'].includes(x.status)); if (!t) { banner('Lô đang chọn không còn việc VGM mở', 'err'); return; } const p = S.people.find((x) => x.id === t.personId); const r = await run({ cmd: 'simulate', person: p.id, text: 'xong ' + t.code }); if (r.ok) banner('Nhịp trả lời ' + p.name + ': ' + String(r.reply || '').split('\n')[0], 'ok'); return; }
    if (k === 'sla') { await run({ cmd: 'clock', addMs: (E.ackSlaMin(S) + 15) * 60000 }, 'Đã tua ' + (E.ackSlaMin(S) + 15) + ' phút. Sự cố chưa ai xác nhận đã leo thang.'); location.hash = 'incidents'; return; }
    if (k === 'agent') { if (window.NhipBot && NhipBot.open) NhipBot.open('Lô nào đang rủi ro nhất và tôi nên làm gì trước?'); return; }
  }
  const toLocal = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()) + 'T' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };

  Object.assign(ACT, {
    theme() { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); Object.keys(KEEP).forEach((k) => { if (KEEP[k].destroy) KEEP[k].destroy(); delete KEEP[k]; }); render(); },
    demo3() { openModal(demoHtml()); },
    closeModal() { closeModal(); },
    goVoyage() { location.hash = 'voyage'; },
    vTab(d) { vTab = d.k; if (replayTimer) { clearInterval(replayTimer); replayTimer = null; } render(); },
    mailTo(d) { mailTo = +d.i; render(); },
    async wxScan(d) { const sh = S.shipments.find((x) => x.id === d.id); if (sh) { await wxScan(sh); render(); } },
    simRun() { SIM.res = E.simulate(S, SIM.ship, SIM.kind, SIM.amount != null ? SIM.amount : E.SIMS[SIM.kind].def); const o = $('simOut'); if (o) o.innerHTML = simResHtml(SIM.res); translate(); },
    simPick(d) { SIM.ship = d.id; SIM.kind = d.k; SIM.amount = null; SIM.res = E.simulate(S, d.id, d.k); render(); setTimeout(() => { const o = $('simOut'); if (o) o.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 50); },
    simClear() { SIM.res = null; render(); },
    async simOpen() { const r = SIM.res; if (!r) return; const def = E.SIMS[r.kind]; await run({ cmd: 'reportIncident', type: def.inc, shipmentId: SIM.ship, text: def.label + ' (' + r.amount + ' ' + r.unit + '), mở từ mô phỏng' }, () => 'Đã mở sự cố thật cho lô. Nhịp báo người liên quan và chờ xác nhận trong 30 phút.'); },
    v3Play() { if (v3Timer) { clearInterval(v3Timer); v3Timer = null; v3Stage = null; render(); return; } v3Stage = 0; render(); v3Timer = setInterval(() => { v3Stage++; if (v3Stage > 3) { clearInterval(v3Timer); v3Timer = null; v3Stage = null; } render(); }, 3200); },
    mapFit() { if (mapRef) mapRef.map.fitBounds(L.latLngBounds(mapRef.ll).pad(0.12)); },
    mapLayer() { if (!mapRef) return; const n = mapRef.layers.length; mapRef.layers[mapLayerIx % n].remove(); mapLayerIx++; mapRef.layers[mapLayerIx % n].addTo(mapRef.map); },
    voyPlay() { if (!mapRef) return; if (voyTimer) { clearInterval(voyTimer); voyTimer = null; paintVoy(); return; } let f = 0; voyTimer = setInterval(() => { if (!mapRef) { clearInterval(voyTimer); voyTimer = null; return; } f = Math.min(1, f + 0.01); voyAt(f); if (f >= 1) { clearInterval(voyTimer); voyTimer = null; paintVoy(); } }, 70); paintVoy(); },
    replayPlay() { if (replayTimer) { clearInterval(replayTimer); replayTimer = null; render(); return; } replayN = 0; replayTimer = setInterval(() => { const n = E.replay(S, pickShip()).length; replayN++; if (replayN >= n) { clearInterval(replayTimer); replayTimer = null; } render(); const c = document.querySelector('.rp.cur'); if (c) c.scrollIntoView({ block: 'nearest' }); }, 900); render(); },
    replayStep() { if (replayN >= 9999) replayN = 0; replayN++; render(); const c = document.querySelector('.rp.cur'); if (c) c.scrollIntoView({ block: 'nearest' }); },
    replayReset() { if (replayTimer) { clearInterval(replayTimer); replayTimer = null; } replayN = 0; render(); },
    ddPaste(d) { const t = $('ddText'); if (t.hidden) { t.hidden = false; t.focus(); const b = document.querySelector('[data-act=ddPaste]'); if (b) b.textContent = 'Đọc đoạn đã dán'; return; } if (!t.value.trim()) { banner('Dán nội dung hợp đồng hoặc L/C trước', 'err'); return; } return ddRead(d.id, t.value); },
    async ddSave(d) { const v = (id) => ($(id) || {}).value || ''; await run({ cmd: 'setDD', shipmentId: d.id, vals: { freeDet: v('ddFreeDet'), freeDem: v('ddFreeDem'), rateDet: v('ddRateDet'), rateDem: v('ddRateDem'), lcShipBy: v('ddShipBy') ? new Date(v('ddShipBy')).getTime() : null, lcExpiry: v('ddExpiry') ? new Date(v('ddExpiry')).getTime() : null } }, 'Đã lưu, Nhịp tính lại DEM/DET và hạn L/C'); },
    async ackInc(d) { const note = (($('ack-' + d.id) || {}).value || '').trim(); await run({ cmd: 'ackIncident', id: d.id, note }, 'Đã xác nhận tiếp nhận sự cố'); },
    runTests() { const t0 = performance.now(); TESTS = E.selfTest(S); TESTS.at = now(); TESTS.ms = Math.round(performance.now() - t0); render(); },
    async scen(d) { await scenario(d.k); },
    async demoStep(d) {
      const k = d.k; closeModal();
      if (k === 'm1load') { location.hash = 'materials'; setTimeout(() => { const b = document.querySelector('[data-act=useSample][data-f^="booking"]'); if (b) b.click(); }, 400); return; }
      if (k === 'm1voy') { vTab = 'voyage'; location.hash = 'voyage'; return; }
      if (k === 'm1trust' || k === 'm3tests') { location.hash = 'settings'; setTimeout(() => { ACT.runTests(); const t = document.querySelector('.tt'); if (t) t.scrollIntoView({ block: 'center' }); }, 400); return; }
      if (k === 'm2inc') { location.hash = 'incidents'; return; }
      if (k === 'm2replay') { vTab = 'explain'; location.hash = 'voyage'; setTimeout(() => ACT.replayPlay(), 400); return; }
      await scenario(k);
    }
  });

  const _banner = banner;
  banner = function (text, kind) { _banner(text, kind); if (text && kind === 'err') setTimeout(() => { const b = $('banner'); if (b && b.textContent === text) b.hidden = true; }, 9000); };
  document.addEventListener('click', (e) => { if (e.target.id === 'banner') e.target.hidden = true; });
  // ---------- vẽ thêm sau mỗi lần trang vẽ lại ----------
  const _r2 = render;
  render = function () {
    if (page === 'trust' || page === 'demo') { page = 'settings'; try { history.replaceState(null, '', '#settings'); } catch (e) { /* bỏ qua */ } }
    _r2();
    if (!S) return;
    paintTopbar();
    const v = $('view');
    if (v) v.querySelectorAll('[data-go=demo],[data-go=trust]').forEach((b) => b.remove());
    if (page === 'overview' && v) { const g = v.querySelector('.hero h1'); if (g && /^Chào /.test(g.textContent)) { g.textContent = 'Tổng quan'; g.className = 'sr'; } }
    if (page === 'overview' && v && !v.querySelector('.cmdc')) { const hero = v.querySelector('.hero'); if (hero) hero.insertAdjacentHTML('afterend', heroHtml()); else v.insertAdjacentHTML('afterbegin', heroHtml()); }
    if (page === 'settings' && v && !v.querySelector('.tt,.trustbox')) v.insertAdjacentHTML('beforeend', '<div class="trustbox">' + trustHtml() + '</div>');
    if (page === 'incidents' && v && !v.querySelector('.simx')) { const h1 = v.querySelector('h1'); const box = h1 && h1.parentElement && h1.parentElement.parentElement === v ? h1.parentElement : null; (box || v.firstElementChild || v).insertAdjacentHTML(box ? 'afterend' : 'afterbegin', simPanel()); }
    if (page === 'incidents' && v && !v.querySelector('.incx')) { const h1 = v.querySelector('h1'); const box = h1 && h1.parentElement && h1.parentElement.parentElement === v ? h1.parentElement : null; (box || v.firstElementChild || v).insertAdjacentHTML(box ? 'afterend' : 'afterbegin', incPanel()); }
    restoreKeeps();
    translate();
  };
  // lệnh mở màn hình bằng lời cho trợ lý (gõ hoặc nói)
  window.NhipUI = (q) => {
    const n = U.norm(q);
    const go = (hash, ans, after) => { location.hash = hash; if (after) setTimeout(after, 350); return { answer: ans, by: 'data' }; };
    if (/^(mo|xem|chuyen|di toi|mo trang)\b/.test(n) || /^(demo|chay kiem thu|kiem thu)/.test(n)) {
      if (/ban do|hai trinh|thoi tiet/.test(n)) { vTab = 'voyage'; return go('voyage', 'Đã mở Hải trình và thời tiết của lô đang chọn.'); }
      if (/3d|ba chieu|mo hinh/.test(n)) { vTab = '3d'; return go('voyage', 'Đã mở mô hình 3D của lô.'); }
      if (/giai trinh|phat lai|replay/.test(n)) { vTab = 'explain'; return go('voyage', 'Đã mở Giải trình và phát lại.'); }
      if (/dem|det|l\/?c|luu cont/.test(n)) { vTab = 'dd'; return go('voyage', 'Đã mở DEM/DET và L/C.'); }
      if (/soan|email|4 ben/.test(n)) { vTab = 'mail'; return go('voyage', 'Đã mở Soạn tin 4 bên.'); }
      if (/kiem thu|kiem chung|test/.test(n)) return go('settings', 'Đã mở Cài đặt, phần Kiểm chứng, và chạy 12 kiểm thử.', () => { ACT.runTests(); const t = document.querySelector('.tt'); if (t) t.scrollIntoView({ block: 'center' }); });
      if (/su co/.test(n)) return go('incidents', 'Đã mở Ứng phó sự cố.');
      if (/ban nop/.test(n)) return go('outputs', 'Đã mở Bản nộp.');
      if (/cong viec|viec/.test(n)) return go('tasks', 'Đã mở Công việc.');
    }
    return null;
  };
  if (window.nhipReady) window.nhipReady.then(() => setTimeout(() => { if (S) render(); }, 50));
})();
