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
  ('Mạng lưới vận chuyển|Shipping network|运输网络|운송 네트워크;Mạng lưới đang chạy|Live network|运行中的网络|운행 네트워크;Mở toàn màn hình|Full screen|全屏|전체 화면;Phẳng|Flat|平面|평면;Địa cầu|Globe|地球|지구본;Bản đồ phẳng|Flat map|平面地图|평면 지도;Địa cầu 3D|3D globe|3D 地球|3D 지구본;Sự cố đang mở|Open incidents|未关闭事故|진행 중 사고;Mốc sắp tới|Next cut-offs|即将截止|다가오는 마감;Việc đang bị chặn|Blocked tasks|受阻任务|막힌 업무;Chờ bạn quyết|Awaiting your decision|待你决定|결정 대기;Tải việc theo người|Workload|人员工作量|담당자별 업무량;Xem hết|See all|查看全部|모두 보기;Đúng tiến độ|On schedule|按计划|일정대로;Đang xử lý|In progress|处理中|진행 중;Có rủi ro|At risk|有风险|위험;Nghiêm trọng|Critical|严重|심각;Đã xong|Completed|已完成|완료;Tất cả|All|全部|전체;Chọn một lô|Pick a shipment|选择一个批次|화물 선택;Mở hồ sơ lô|Open shipment|打开批次档案|화물 열기;Xem sự cố|View incident|查看事故|사고 보기;Xem nội dung|Preview|查看内容|내용 보기;Tải file|Download|下载|다운로드;Đọc và lập kế hoạch|Read and plan|读取并制定计划|읽고 계획;Tổng quan|Overview|总览|개요;Bản nộp|Submissions|提交文件|제출물;AI Agent|AI Agent|AI 智能体|AI 에이전트;Hồ sơ lô 360|Shipment 360|货运 360|화물 360;Giao việc|Assign work|分派任务|업무 배정;Công việc|Tasks|任务|업무;Lô hàng|Shipments|货运批次|화물;Nhân sự và vai trò|Team and roles|人员与角色|팀과 역할;Sự cố|Incidents|事故|사고;Tài liệu demo|Sample files|示例文件|샘플 파일;Kiến thức|Knowledge|知识库|지식;Báo cáo tuần|Weekly report|周报|주간 보고;Hỏi Nhịp|Ask Nhịp|问 Nhịp|Nhịp에게 묻기;Nhật ký|Activity log|日志|활동 기록;Cài đặt và kết nối|Settings|设置与连接|설정 및 연결;Kết nối|Connections|连接|연결;Dữ liệu thật|Live data|实时数据|실시간 데이터;Tất cả lô|All shipments|全部批次|전체 화물;Rủi ro thấp|Low risk|低风险|낮은 위험;Rủi ro trung bình|Medium risk|中风险|중간 위험;Rủi ro cao|High risk|高风险|높은 위험;Đang mở|Open|进行中|진행 중;Quá hạn|Overdue|已逾期|기한 초과;Vướng|Blocked|受阻|막힘;Đã xong|Done|已完成|완료;Tất cả|All|全部|전체;Mã|Code|编号|코드;Việc|Task|任务|업무;Người làm|Owner|负责人|담당자;Hạn|Due|截止|기한;Trạng thái|Status|状态|상태;Chưa nhận|Not accepted|未接收|미수락;Chờ việc trước|Waiting|等待前序|선행 대기;Đang làm|In progress|处理中|진행 중;Xong|Done|完成|완료;Nộp file|Submit file|提交文件|파일 제출;Thu gọn|Collapse|收起|접기;Xem và duyệt|Review|查看并审批|검토;Hải trình và thời tiết|Voyage and weather|航程与天气|항로와 날씨;Mô hình 3D|3D model|3D 模型|3D 모델;Giải trình và phát lại|Explain and replay|决策解释与回放|설명과 재생;DEM/DET và L/C|DEM/DET and L/C|滞箱费与信用证|DEM/DET 및 L/C;Soạn tin 4 bên|Drafts for 4 parties|四方消息草稿|4자 메시지 초안;Quét thời tiết|Scan weather|扫描天气|날씨 조회;Quét lại|Rescan|重新扫描|다시 조회;Căn khung|Fit view|适配视图|화면 맞춤;Đổi nền bản đồ|Change basemap|切换底图|지도 변경;Mô phỏng hành trình|Play voyage|模拟航程|항로 재생;Hải trình tham khảo|Reference route|参考航线|참고 항로;Cảng đi|Port of loading|起运港|선적항;Cảng đến|Port of discharge|目的港|양하항;An toàn|Safe|安全|안전;Theo dõi|Watch|关注|주의;Cảnh báo|Alert|警报|경보;Lỗi nguồn|Source error|数据源错误|출처 오류;Lưu và tính lại|Save and recalculate|保存并重新计算|저장 후 재계산;Đóng|Close|关闭|닫기;Mô phỏng và dự báo sự cố|Incident simulation and forecast|事故模拟与预测|사고 시뮬레이션 및 예측;Chạy mô phỏng|Run simulation|运行模拟|시뮬레이션 실행;Kiểm chứng và kiểm thử|Verification and tests|核验与测试|검증 및 테스트;Chạy 12 kiểm thử|Run 12 tests|运行 12 项测试|테스트 12개 실행;Mở hồ sơ lô 360|Open Shipment 360|打开货运 360|화물 360 열기;Mô phỏng sự cố|Simulate incidents|模拟事故|사고 시뮬레이션;Kiểm chứng dữ liệu|Verify data|核验数据|데이터 검증;Xác nhận tiếp nhận|Acknowledge|确认接手|접수 확인;Số liệu theo hợp đồng|Contract terms|合同条款|계약 조건;Tự điền từ văn bản|Auto-fill from document|从文件自动填写|문서에서 자동 입력;Chọn tệp|Choose file|选择文件|파일 선택;Dán nội dung|Paste text|粘贴内容|내용 붙여넣기;Điểm yếu từng lô|Weak spots per shipment|各批次薄弱环节|화물별 취약점;Mở sự cố thật|Open real incident|创建真实事故|실제 사고 등록;Phát hiện|Detected|发现|감지;Phân công|Assigned|分派|배정;Đã báo|Notified|已通知|통보됨;Đã xác nhận|Acknowledged|已确认|확인됨;Đang xử lý|Handling|处理中|처리 중;Đã đóng|Closed|已关闭|종료;Ngôn ngữ|Language|语言|언어;Agent tự làm|Agent did|智能体已完成|에이전트 처리;Ai làm|Who|负责人|담당자;Ai đang trễ?|Who is late?|谁逾期了？|누가 늦었나요?;Ai đang vướng?|Who is blocked?|谁受阻？|누가 막혔나요?;Báo vắng và bàn giao việc|Report absence and hand over|报告缺勤并交接|부재 보고 및 인계;Bắt đầu với booking mẫu|Start with a sample booking|从示例订舱开始|샘플 부킹으로 시작;Chép|Copy|复制|복사;Chưa nộp|Not submitted|未提交|미제출;Chọn file mẫu|Choose a sample file|选择示例文件|샘플 파일 선택;Chờ bạn duyệt|Waiting for your approval|等待您审批|승인 대기;Chứng từ|Documents|单证|서류;Con người quyết|People decide|由人决定|사람이 결정;Còn lại|Remaining|剩余|남음;Cần bạn quyết định|Needs your decision|需要您决定|결정 필요;Duyệt|Approve|审批|승인;Dùng email báo sự cố mẫu|Use a sample incident email|使用示例事故邮件|샘플 사고 이메일 사용;Dùng để|Used for|用途|용도;Dự báo và sự cố|Forecast and incidents|预测与事故|예측과 사고;Ghi sự cố và phân công|Log incident and assign|记录事故并分派|사고 기록 및 배정;Giới hạn|Limits|限制|제한;Giờ gửi tóm tắt cuối ngày|Daily summary time|每日汇总时间|일일 요약 시간;Gợi ý cho tuần tới|Suggestions for next week|下周建议|다음 주 제안;Gợi ý tuần tới|Next week suggestions|下周建议|다음 주 제안;Gửi email kèm Excel và Word|Email with Excel and Word|发送附 Excel 和 Word 的邮件|Excel·Word 첨부 이메일 발송;Gửi email thử|Send test email|发送测试邮件|테스트 이메일 발송;Hiện link của cả đội|Show team links|显示团队链接|팀 링크 보기;Hỏi|Ask|提问|질문;Khoá kết nối|Connection keys|连接密钥|연결 키;Khôi phục|Restore|恢复|복원;Kiểm tra lại|Check again|重新检查|다시 확인;Kịch bản thử ngoại lệ|Exception test scenarios|异常测试场景|예외 테스트 시나리오;Kiểm thử logic T01 tới T12|Logic tests T01 to T12|逻辑测试 T01 至 T12|로직 테스트 T01~T12;Loại|Type|类型|유형;Là gì|What it is|是什么|정의;Lô|Shipment|批次|화물;Lưu cài đặt|Save settings|保存设置|설정 저장;Lưu lịch|Save schedule|保存日程|일정 저장;Lưu nhân sự|Save team|保存人员|팀 저장;Lưu và kiểm tra|Save and check|保存并检查|저장 후 확인;Lịch chạy mỗi phút|Runs every minute|每分钟运行|매분 실행;Lỗi|Error|错误|오류;Lỗi hay gặp|Common mistakes|常见错误|흔한 실수;Mô tả|Description|描述|설명;Mở hoặc tải file|Open or download file|打开或下载文件|파일 열기 또는 다운로드;Mức tự chủ và lịch nhắc|Autonomy and reminders|自主程度与提醒|자율 수준과 알림;Nghỉ phép|Leave|休假|휴가;Nguồn|Source|来源|출처;Nguồn tham khảo|References|参考来源|참고 자료;Nhận tin Zalo và lịch chạy|Zalo messages and schedule|Zalo 消息与运行计划|Zalo 메시지와 실행 일정;Nhập nhân sự từ file|Import team from file|从文件导入人员|파일에서 팀 가져오기;Nhắc trước hạn (giờ)|Remind before due (hours)|截止前提醒（小时）|기한 전 알림(시간);Nhắc và báo trễ|Reminders and late alerts|提醒与逾期通知|알림 및 지연 경보;Nhịp chia việc theo vai trò|Nhịp splits work by role|Nhịp 按角色分派任务|Nhịp가 역할별로 업무 분배;Nhịp vừa làm gì|What Nhịp just did|Nhịp 刚做了什么|Nhịp가 방금 한 일;Nói|Speak|语音|말하기;Năng lực và dự phòng|Skills and backup|能力与备岗|역량과 백업;Nối webhook Zalo|Connect Zalo webhook|连接 Zalo Webhook|Zalo 웹훅 연결;Nội dung|Content|内容|내용;Phân tích|Analyze|分析|분석;Phí|Fees|费用|비용;Phòng rủi ro cho từng lô|Risk prevention per shipment|各批次风险防范|화물별 위험 예방;Phụ trách|In charge|负责|담당;Quy trình FCL|FCL process|整箱流程|FCL 프로세스;Rủi ro cần để ý|Risks to watch|需关注的风险|주의할 위험;Sao lưu toàn bộ|Back up everything|全部备份|전체 백업;Sức khoẻ nguồn dữ liệu|Data source health|数据源状态|데이터 출처 상태;Thuật ngữ|Glossary|术语|용어;Thêm người|Add person|添加人员|인원 추가;Thông báo|Notifications|通知|알림;Tiếng Việt|Tiếng Việt|Tiếng Việt|Tiếng Việt;Toàn bộ nhật ký|Full log|全部日志|전체 기록;Trang việc riêng của từng người|Personal task pages|个人任务页面|개인 업무 페이지;Tình hình hôm nay|Today|今日概况|오늘 현황;Tình trạng việc|Task status|任务状态|업무 상태;Tìm|Search|搜索|검색;Tải Excel|Download Excel|下载 Excel|Excel 다운로드;Tải Word|Download Word|下载 Word|Word 다운로드;Tất cả bản đã nộp|All submissions|全部提交|전체 제출물;Tự gửi|Auto send|自动发送|자동 발송;Vai trò|Role|角色|역할;Việc đang mở|Open tasks|进行中的任务|진행 중 업무;Vòng làm việc của agent|Agent loop|智能体工作循环|에이전트 작업 루프;Xem trước|Preview|预览|미리보기;Xem và in|View and print|查看并打印|보기 및 인쇄;Xong và bàn giao|Done and handed over|完成并交接|완료 및 인계;Xuất CSV|Export CSV|导出 CSV|CSV 내보내기;Xếp loại|Rating|评级|등급;Điểm|Score|分数|점수;Đúng hạn|On time|按时|정시;Đăng xuất trang này|Sign out|退出登录|로그아웃;Đưa vào Nhịp|Send to Nhịp|导入 Nhịp|Nhịp에 넣기;Địa chỉ|Address|地址|주소;Đọc to câu trả lời|Read answers aloud|朗读回答|답변 읽어 주기;Đội ngũ|Team|团队|팀;Phương thức|Method|方式|방식;Hải quan làm gì|What customs does|海关职责|세관 업무;Mức độ:|Severity:|程度：|강도:;Bây giờ|Now|当前|현재;Sau sự cố|After incident|事故后|사고 후;Mốc|Milestone|节点|기준점;Nên làm ngay|Do now|立即处理|즉시 할 일;Xoá kết quả|Clear result|清除结果|결과 지우기;Mở sự cố thật cho lô này|Open a real incident for this shipment|为该批次创建真实事故|이 화물에 실제 사고 등록;Chạy trên bản sao, không nhắn ai|Runs on a copy, messages no one|在副本上运行，不发送消息|복사본에서 실행, 메시지 없음;Kịch bản|Scenario|场景|시나리오;Phát các công đoạn|Play the stages|播放各环节|단계 재생;Dừng|Stop|停止|정지;Mô phỏng · giờ đã tua|Simulation · clock shifted|模拟 · 时间已快进|시뮬레이션 · 시간 이동;Đang dùng mặc định|Using defaults|使用默认值|기본값 사용 중;Bạn nhập|Entered by you|您填写|직접 입력;Nhịp tự điền từ văn bản|Auto-filled by Nhịp|Nhịp 已从文件自动填写|Nhịp가 문서에서 자동 입력;Đọc đoạn đã dán|Read pasted text|读取粘贴内容|붙여넣은 내용 읽기;Điều phối|Coordination|调度|조정;Theo dõi lô|Tracking|跟踪|추적;Trợ lý AI|AI assistant|AI 助手|AI 도우미;Hệ thống|System|系统|시스템;Sự cố và dự báo|Incidents and forecast|事故与预测|사고와 예측;Hồ sơ lô|Shipment file|批次档案|화물 정보;Tiến độ và rủi ro|Schedule and risk|进度与风险|일정과 위험;Soạn tin|Compose|撰写消息|메시지 작성;Tiến độ và rủi ro của lô|Shipment schedule and risk|批次进度与风险|화물 일정과 위험;Thử một sự cố cho lô này|Try an incident on this shipment|对该批次模拟事故|이 화물로 사고 시험;Chạy theo thời gian|Play over time|按时间播放|시간순 재생;Tiến độ dự kiến của từng bước|Planned schedule of each step|各步骤计划进度|단계별 예정 일정;Xác suất kịp từng mốc|Chance of meeting each milestone|各节点按时概率|기준점별 준수 확률;Tiến độ trước và sau sự cố|Schedule before and after the incident|事故前后进度|사고 전후 일정;Xác suất kịp mốc khi có sự cố này|Chance of meeting milestones with this incident|发生该事故时的按时概率|이 사고 발생 시 준수 확률;Bước ảnh hưởng nhiều nhất tới mốc này|Steps that drive this milestone most|对该节点影响最大的步骤|이 기준점에 가장 큰 영향을 주는 단계;Mô hình tính thế nào|How the model works|模型如何计算|모델 계산 방식;Từng mốc|Each milestone|各节点|기준점별;Mục đích|Purpose|目的|목적;Kênh|Channel|渠道|채널;Giọng|Tone|语气|어조;Trang trọng|Formal|正式|격식;Thân thiện|Friendly|友好|친근;Đưa vào tin|Include|包含内容|포함 항목;Tiêu đề|Subject|主题|제목;Viết lại bằng AI|Rewrite with AI|用 AI 改写|AI로 다시 쓰기;Ghi vào hồ sơ lô|Log to shipment file|记录到批次档案|화물 기록에 남기기;Soạn lại từ dữ liệu|Rebuild from data|按数据重新生成|데이터로 다시 작성;Mở trong ứng dụng email|Open in email app|在邮件应用中打开|이메일 앱에서 열기;Chép tiêu đề và nội dung|Copy subject and message|复制主题和内容|제목과 내용 복사;Khách hàng|Customer|客户|고객;Hãng tàu|Carrier|船公司|선사;Nhà xe, hải quan|Trucking, customs|车队、海关|운송사·세관;Kế toán, ban giám đốc|Accounting, management|财务、管理层|회계·경영진').split(';').forEach((r) => { const [vi, en, zh, ko] = r.split('|'); D[vi] = { en, zh, ko }; });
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
  for (let i = PAGES.length - 1; i >= 0; i--) if (PAGES[i][0] === 'demo') PAGES.splice(i, 1);
  LOBAR_PAGES.push('shipments');
  if (!PAGES.some((p) => p[0] === 'network')) PAGES.push(['network', 'Mạng lưới vận chuyển']);
  const NAV_ORDER = [['Điều phối', ['overview', 'assign', 'tasks', 'outputs']], ['Theo dõi lô', ['shipments', 'network', 'incidents']], ['Đội ngũ', ['people', 'report']], ['Trợ lý AI', ['agent', 'ask', 'knowledge']], ['Hệ thống', ['materials', 'log', 'settings']]];
  { const lab = { incidents: 'Sự cố và dự báo', shipments: 'Lô hàng' }; const byK = Object.fromEntries(PAGES.map((p) => [p[0], p])); const order = NAV_ORDER.flatMap((g) => g[1]); const rest = PAGES.filter((p) => !order.includes(p[0])); const next = order.filter((k) => byK[k]).map((k) => [k, lab[k] || byK[k][1]]).concat(rest); PAGES.length = 0; next.forEach((p) => PAGES.push(p)); }
  function navGroups() { const nav = $('nav'); if (!nav) return; NAV_ORDER.forEach(([g, ks]) => { const a = nav.querySelector('a[href="#' + ks[0] + '"]'); if (a && !(a.previousElementSibling && a.previousElementSibling.classList.contains('navg'))) a.insertAdjacentHTML('beforebegin', '<div class="navg">' + g + '</div>'); }); }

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
  // ---------- mô hình tiến độ: Gantt cả quy trình, đường găng, Monte Carlo ----------
  const MCC = {};
  const stKey = () => S.tasks.map((t) => t.status[0] + (t.effort || 0) + (t.personId || '').slice(0, 2)).join('') + '|' + Math.floor(E.clock(S) / 600000);
  function mcOf(shId, kind, amount) { const k = shId + '|' + (kind || '') + '|' + (amount || '') + '|' + stKey(); if (!MCC[k]) { const ks = Object.keys(MCC); if (ks.length > 30) delete MCC[ks[0]]; MCC[k] = E.monteCarlo(S, shId, { kind, amount, runs: 400 }); } return MCC[k]; }
  const pct = (p) => Math.round(p * 100) + '%';
  const GV = {}; // dữ liệu Gantt đang hiện, cho thanh kéo thời gian
  function ganttSvg(id, tl, after, p80) {
    const rows = tl.rows; if (!rows.length) return '<p class="meta">Lô chưa có việc nào.</p>';
    const aRows = after ? Object.fromEntries(after.rows.map((r) => [r.code, r])) : {};
    const cuts = tl.anchors.map((a) => ({ k: a.k, label: a.label, t: a.cut, slack: a.slack, done: a.done }));
    const cutsA = after ? after.anchors.filter((a) => { const b = tl.anchors.find((x) => x.k === a.k); return b && b.cut !== a.cut; }) : [];
    const openR = rows.filter((r) => !r.done), live = [tl.now].concat(openR.map((r) => r.start), openR.map((r) => r.end), cuts.filter((c) => !c.done).map((c) => c.t), after ? after.rows.filter((r) => !r.done).map((r) => r.end) : [], Object.values(p80 || {})).filter(Boolean);
    const t0 = Math.min(tl.now - 12 * 3600e3, ...openR.map((r) => r.start)) - 2 * 3600e3, t1 = Math.max(...live) + 6 * 3600e3;
    const W = 1000, L = 250, RH = 32, TOP = 40, Hh = TOP + rows.length * RH + 26;
    const X = (t) => L + (t - t0) / (t1 - t0) * (W - L - 12);
    const crit = new Set(tl.crit);
    let g = '';
    // lưới ngày
    const d = new Date(t0); d.setHours(0, 0, 0, 0); for (let t = d.getTime() + 864e5; t < t1; t += 864e5) { const x = X(t); g += '<line class="gd" x1="' + x + '" y1="' + (TOP - 6) + '" x2="' + x + '" y2="' + (Hh - 20) + '"/><text class="gdl" x="' + (x + 4) + '" y="' + (Hh - 6) + '">' + U.dm(t) + '</text>'; }
    rows.forEach((r, i) => {
      const y = TOP + i * RH, cls = r.done ? 'g-done' : r.status === 'blocked' ? 'g-block' : crit.has(r.code) ? 'g-crit' : 'g-open';
      if (i % 2) g += '<rect class="gz" x="0" y="' + y + '" width="' + W + '" height="' + RH + '"/>';
      g += '<text class="gl" x="8" y="' + (y + 14) + '"><tspan class="gc">' + h(r.code) + '</tspan> ' + h(r.title.length > 30 ? r.title.slice(0, 29) + '…' : r.title) + '</text><text class="gp" x="8" y="' + (y + 27) + '">' + h(r.person) + (crit.has(r.code) ? ' · đường găng' : '') + '</text>';
      const x1 = Math.max(L - 2, X(r.start)), x2 = Math.max(X(Math.max(r.end, t0)), x1 + 3);
      g += '<rect class="gb ' + cls + '" x="' + x1 + '" y="' + (y + 6) + '" width="' + (x2 - x1) + '" height="' + (after ? 11 : 16) + '" rx="4"><title>' + h(r.code + ' ' + r.title + ': ' + U.when(r.start) + ' → ' + U.when(r.end) + (r.done ? ' (đã xong)' : '')) + '</title></rect>';
      if (!r.done && p80 && p80[r.code] && p80[r.code] > r.end) { const xp = X(Math.min(p80[r.code], t1)); g += '<line class="gw" x1="' + x2 + '" y1="' + (y + 14) + '" x2="' + xp + '" y2="' + (y + 14) + '"/><line class="gw" x1="' + xp + '" y1="' + (y + 9) + '" x2="' + xp + '" y2="' + (y + 19) + '"><title>80% khả năng xong trước ' + U.when(p80[r.code]) + '</title></line>'; }
      const a = aRows[r.code]; if (after && a && !r.done) { const ax1 = Math.max(L - 2, X(a.start)), ax2 = Math.max(X(Math.min(a.end, t1)), ax1 + 3); g += '<rect class="gb g-after" x="' + ax1 + '" y="' + (y + 19) + '" width="' + (ax2 - ax1) + '" height="8" rx="3"><title>' + h('Sau sự cố: ' + U.when(a.start) + ' → ' + U.when(a.end)) + '</title></rect>'; }
    });
    cuts.filter((c) => c.t >= t0 && c.t <= t1).forEach((c, j) => { const x = X(c.t), ok = c.done || c.slack >= 0; g += '<line class="gcut ' + (ok ? 'ok' : 'bad') + '" x1="' + x + '" y1="' + (TOP - 8) + '" x2="' + x + '" y2="' + (Hh - 20) + '"/><text class="gcl ' + (ok ? 'ok' : 'bad') + '" x="' + (x + 3) + '" y="' + (12 + (j % 2) * 13) + '">' + h(c.label.replace('Tàu chạy (ETD)', 'ETD').replace('Cut-off ', '').replace(' cut-off', '')) + '</text>'; });
    cutsA.filter((c) => c.cut > t1).forEach((c, j) => { g += '<text class="gcl aft" text-anchor="end" x="' + (W - 6) + '" y="' + (TOP - 8 - j * 12) + '">' + h(c.label.replace('Tàu chạy (ETD)', 'ETD') + ' mới ' + U.dm(c.cut)) + ' →</text>'; });
    cutsA.filter((c) => c.cut <= t1).forEach((c) => { const x = X(c.cut); g += '<line class="gcut aft" x1="' + x + '" y1="' + (TOP - 8) + '" x2="' + x + '" y2="' + (Hh - 20) + '"><title>' + h(c.label + ' sau sự cố: ' + U.when(c.cut)) + '</title></line>'; });
    const xn = X(tl.now); g += '<line class="gnow" x1="' + xn + '" y1="' + (TOP - 8) + '" x2="' + xn + '" y2="' + (Hh - 20) + '"/><text class="gnl" x="' + (xn + 3) + '" y="' + (TOP - 2) + '">bây giờ</text>';
    g += '<line id="' + id + '-cur" class="gcur" x1="' + xn + '" y1="' + (TOP - 8) + '" x2="' + xn + '" y2="' + (Hh - 20) + '"/>';
    GV[id] = { tl, after, t0, t1, X, W, L };
    return '<div class="gwrap"><svg class="gantt" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Biểu đồ tiến độ các bước của lô">' + g + '</svg></div>' +
      '<div class="gctl"><button class="sm pri" data-act="gPlay" data-id="' + id + '">Chạy theo thời gian</button><input type="range" id="' + id + '-s" class="gslide" data-g="' + id + '" min="0" max="1000" value="' + Math.round((tl.now - t0) / (t1 - t0) * 1000) + '" aria-label="Kéo để xem lô ở từng thời điểm"><span class="meta" id="' + id + '-t">Kéo thanh để xem tại mỗi thời điểm ai đang làm gì và còn bao lâu tới cut-off.</span></div>' +
      '<div class="glegend"><span><i class="g-done"></i>Đã xong</span><span><i class="g-open"></i>Kế hoạch</span><span><i class="g-crit"></i>Đường găng (trễ bước này là trễ mốc)</span>' + (after ? '<span><i class="g-after"></i>Sau sự cố</span>' : '') + (p80 ? '<span><i class="g-w"></i>Mức 80% khả năng</span>' : '') + '<span><i class="g-cut"></i>Cut-off</span></div>';
  }
  function gAt(id, f) {
    const G = GV[id]; if (!G) return; const t = G.t0 + (G.t1 - G.t0) * f, src = G.after || G.tl;
    const line = document.getElementById(id + '-cur'); if (line) { const x = G.X(t); line.setAttribute('x1', x); line.setAttribute('x2', x); }
    const doing = src.rows.filter((r) => r.start <= t && r.end > t), done = src.rows.filter((r) => r.end <= t).length;
    const next = src.anchors.filter((a) => a.cut > t).sort((a, b) => a.cut - b.cut)[0];
    const el = document.getElementById(id + '-t'); if (el) el.innerHTML = '<b>' + U.when(t) + '</b>: xong ' + done + '/' + src.rows.length + ' bước' + (doing.length ? ', đang làm ' + doing.slice(0, 3).map((r) => h(r.code) + ' (' + h(r.person) + ')').join(', ') : '') + (next ? ', còn ' + U.dur(next.cut - t).replace(/^(còn|quá) /, '') + ' tới ' + h(next.label) : ', đã qua mọi mốc');
  }
  const GT = {};
  document.addEventListener('input', (e) => { if (e.target.classList && e.target.classList.contains('gslide')) { const id = e.target.dataset.g; if (GT[id]) { clearInterval(GT[id]); GT[id] = null; } gAt(id, +e.target.value / 1000); } });
  function mcHtml(mc, base) {
    if (!mc || mc.error) return '';
    const card = (a) => { const b = base && base.anchors.find((x) => x.k === a.k); const cls = a.done ? 'ok' : a.p >= 0.8 ? 'ok' : a.p >= 0.5 ? 'warn' : 'bad';
      return '<div class="mcc ' + cls + '"><span>' + h(a.label) + '</span><b>' + (a.done ? 'Đã xong' : pct(a.p)) + '</b>' + (b && !a.done && Math.round(b.p * 100) !== Math.round(a.p * 100) ? '<em>trước đó ' + pct(b.p) + '</em>' : '') + (a.done ? '' : '<small>50%: ' + U.when(a.p50) + '<br>80%: ' + U.when(a.p80) + '</small>') + '</div>'; };
    let hist = '';
    if (mc.hist) {
      const bs = mc.hist.bins, mx = Math.max(...bs.map((b) => b.n), 1), W = 520, Hh = 150, bw = (W - 20) / bs.length;
      const zeroI = bs.findIndex((b) => b.to > 0), x0 = 10 + (zeroI < 0 ? bs.length : zeroI + (0 - bs[Math.max(0, zeroI)].from) / (bs[0].to - bs[0].from)) * bw;
      hist = '<div class="mch"><h3 class="sub3">Phân bố giờ xong trước mốc ' + h(mc.hist.label) + ' (' + mc.runs + ' lần chạy)</h3><svg viewBox="0 0 ' + W + ' ' + (Hh + 26) + '" role="img" aria-label="Biểu đồ phân bố">' +
        bs.map((b, i) => { const hh = b.n / mx * (Hh - 10); return '<rect class="' + (b.from >= 0 ? 'hl' : 'hk') + '" x="' + (10 + i * bw + 1) + '" y="' + (Hh - hh) + '" width="' + (bw - 2) + '" height="' + hh + '" rx="2"><title>' + Math.round(b.from) + ' đến ' + Math.round(b.to) + ' giờ so với cut-off: ' + b.n + ' lần</title></rect>'; }).join('') +
        '<line class="hcut" x1="' + x0 + '" y1="0" x2="' + x0 + '" y2="' + Hh + '"/><text class="hlab" x="' + (x0 + 4) + '" y="12">cut-off</text><text class="hlab" x="10" y="' + (Hh + 18) + '">sớm ' + Math.abs(Math.round(bs[0].from)) + ' giờ</text><text class="hlab" text-anchor="end" x="' + (W - 10) + '" y="' + (Hh + 18) + '">' + (bs[bs.length - 1].to > 0 ? 'trễ ' + Math.round(bs[bs.length - 1].to) + ' giờ' : '') + '</text></svg></div>';
    }
    const drv = mc.drivers.length ? '<div class="mcd"><h3 class="sub3">Bước ảnh hưởng nhiều nhất tới mốc này</h3>' + mc.drivers.map((d) => '<div class="drv"><span>' + h(d.code) + ' ' + h(d.title) + ' <em>' + h(d.person) + '</em></span><i style="--w:' + Math.round(d.corr * 100) + '%"></i><b>' + d.corr.toFixed(2) + '</b></div>').join('') + '<p class="meta">Hệ số tương quan giữa độ trễ của bước và giờ xong của mốc: càng gần 1 thì càng nên ưu tiên giữ đúng hạn bước đó.</p></div>' : '';
    return '<div class="mcg">' + mc.anchors.map(card).join('') + '</div><div class="mcrow">' + hist + drv + '</div>' +
      '<details class="mcass"><summary>Mô hình tính thế nào</summary><p class="meta">Nhịp dựng đường găng từ thứ tự phụ thuộc giữa các bước, giờ làm việc và lượng việc đang có của từng người, rồi chạy ' + mc.runs + ' lần mô phỏng Monte Carlo. Mỗi lần, thời lượng từng bước lấy ngẫu nhiên theo phân phối tam giác quanh công ước tính, cộng thêm các sự cố hay gặp theo xác suất. Tỉ lệ số lần xong trước cut-off là xác suất kịp. Đây là tham số giả định, nên chỉnh theo số liệu thật của đội.</p><table class="tbl"><thead><tr><th>Sự cố giả định</th><th>Xác suất mỗi lô</th><th>Số lần xảy ra trong mô phỏng</th></tr></thead><tbody>' + mc.events.map((ev) => '<tr><td>' + h(ev.label) + '</td><td>' + pct(ev.p) + '</td><td>' + pct(ev.hit) + '</td></tr>').join('') + '</tbody></table></details>';
  }
  function modelHtml(sh, res) {
    const id = 'g' + sh.id.slice(0, 6) + (res ? 's' : 'b');
    const base = mcOf(sh.id), tl = res ? res.tlBefore : E.timeline(S, sh);
    const mc = res ? mcOf(sh.id, res.kind, res.amount) : base;
    return '<div class="model"><h3 class="sub3">' + (res ? 'Tiến độ trước và sau sự cố' : 'Tiến độ dự kiến của từng bước') + '</h3>' + ganttSvg(id, tl, res ? res.tlAfter : null, mc.taskP80) +
      '<h3 class="sub3">' + (res ? 'Xác suất kịp mốc khi có sự cố này' : 'Xác suất kịp từng mốc') + '</h3>' + mcHtml(mc, res ? base : null) + '</div>';
  }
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
    if (!r) { const sh0 = S.shipments.find((x) => x.id === SIM.ship); return '<p class="meta">Chọn lô, kịch bản và mức độ rồi bấm Chạy mô phỏng. Nhịp chạy trên bản sao dữ liệu, không đổi việc thật và không nhắn cho ai. Bên dưới là mô hình hiện tại của lô.</p>' + (sh0 ? modelHtml(sh0, null) : ''); }
    if (r.error) return '<p class="err-t">' + h(r.error) + '</p>';
    const eta = r.etaBefore && r.etaAfter && r.etaAfter !== r.etaBefore ? ', ETA ' + U.when(r.etaBefore) + ' thành ' + U.when(r.etaAfter) : '';
    const dd = r.ddBefore.rateSet && r.ddAfter.cost !== r.ddBefore.cost ? '<p>Phí lưu cont dự kiến: ' + U.money(r.ddBefore.cost) + ' thành <b>' + U.money(r.ddAfter.cost) + '</b></p>' : '';
    const lossH = Math.round(r.loss / 3600e3);
    return '<div class="simsum ' + (r.broke ? 'bad' : lossH >= 6 ? 'warn' : 'ok') + '"><b>' + (r.broke ? 'Vỡ thêm ' + r.broke + ' mốc' : lossH >= 1 ? 'Lùi thêm ' + hrs(r.loss) + ' ở ' + h(r.lossAt) : 'Gần như không ảnh hưởng') + '</b><span>Nếu ' + h(r.label.toLowerCase()) + ' ' + r.amount + ' ' + r.unit + ': rủi ro ' + r.riskBefore + ' thành ' + r.riskAfter + ' điểm' + eta + '.</span>' + (r.lateBefore.length ? '<span class="meta">Đang trễ sẵn trước khi có sự cố: ' + r.lateBefore.map(h).join(', ') + '</span>' : '') + '</div>' +
      (S.shipments.find((x) => x.id === SIM.ship) ? modelHtml(S.shipments.find((x) => x.id === SIM.ship), r) : '') + '<h3 class="sub3">Từng mốc</h3><table class="tbl simt"><thead><tr><th>Mốc</th><th>Hạn</th><th>Bây giờ</th><th>Sau sự cố</th></tr></thead><tbody>' + r.anchors.map((a) => '<tr class="' + (a.broke ? 'broke' : '') + '"><td>' + h(a.label) + '</td><td>' + (a.cut ? U.when(a.cut) : '') + '</td><td>' + slackTxt(a.before, a.done) + '</td><td><b class="' + (a.done ? '' : a.after < 0 ? 'bad-t' : a.after < 6 * 3600e3 ? 'warn-t' : 'ok-t') + '">' + slackTxt(a.after, a.done) + '</b></td></tr>').join('') + '</tbody></table>' + dd +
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
      weak.map(({ sh, w }) => '<div class="wk"><div class="row" style="justify-content:space-between"><b>' + h(sh.code) + '</b>' + (() => { const rk = riskOf(sh), m = mcOf(sh.id), e = m.anchors && m.anchors.find((x) => x.k === 'etd'); return '<span class="lvl ' + (rk.level === 'Cao' ? 'bad' : rk.level === 'Trung bình' ? 'warn' : 'ok') + '">Rủi ro ' + h(rk.level.toLowerCase()) + (e && !e.done ? ' · kịp tàu ' + pct(e.p) : '') + '</span>'; })() + '</div>' + (w.length ? w.map((x) => '<button class="wkb ' + (x.broke ? 'bad' : x.loss >= 6 * 3600e3 ? 'warn' : 'ok') + '" data-act="simPick" data-id="' + sh.id + '" data-k="' + x.k + '"><span>' + h(x.label) + ' ' + x.amount + ' ' + x.unit + '</span><b>' + (x.broke ? 'vỡ ' + x.broke + ' mốc' : x.loss >= 3600e3 ? 'lùi ' + hrs(x.loss) : 'ổn') + '</b></button>').join('') : '<p class="meta">Các bước đã xong, lô không còn điểm yếu.</p>') + '</div>').join('') + '</div></section>';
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
  let vTab = 'info';
  const WX = {}; // thời tiết theo lô: { at, pts: [{hs, gust, err}] }
  const pickShip = () => S.shipments.find((s) => s.id === taskShip) || (typeof focusedShip === 'function' ? focusedShip() : S.shipments[0]);
  const LV = { SAFE: ['An toàn', 'ok'], WATCH: ['Theo dõi', 'warn'], ALERT: ['Cảnh báo', 'bad'], NO_DATA: ['Ngoài lưới biển', 'muted'], ERR: ['Lỗi nguồn', 'muted'], WAIT: ['Chưa quét', 'muted'] };
  const _shipList = VIEWS.shipments;
  VIEWS.shipments = () => {
    const sel = S.shipments.find((x) => x.id === taskShip);
    if (!sel) return _shipList().replace(/<h1>Lô hàng<\/h1><p class="sub">[\s\S]*?<\/p>/, '<h1>Lô hàng</h1><p class="sub">Bấm một lô ở thanh trên cùng để mở hồ sơ đầy đủ: tiến độ và xác suất kịp mốc, hải trình, mô hình 3D, DEM/DET và L/C, soạn tin, giải trình. Dưới đây là tất cả lô.</p>');
    return lotView(sel);
  };
  VIEWS.voyage = () => VIEWS.shipments();
  function lotView(sh) {
    if (!sh) return '<div><h1>Hồ sơ lô 360</h1></div><section class="card"><div class="empty">Chưa có lô nào. Vào Giao việc hoặc Tài liệu demo để nạp booking.</div></section>';
    const r = E.route(S, sh), tabs = [['info', 'Hồ sơ lô'], ['plan', 'Tiến độ và rủi ro'], ['voyage', 'Hải trình và thời tiết'], ['cont', 'Container và đóng hàng'], ['dd', 'DEM/DET và L/C'], ['mail', 'Soạn tin'], ['explain', 'Giải trình và phát lại']];
    const head = '<section class="card lohead" data-tone="navy"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">Lô ' + h(sh.code) + (sh.customer ? ' · ' + h(sh.customer) : '') + '</h2><div class="meta">' + [sh.booking && 'booking ' + sh.booking, sh.vessel && 'tàu ' + sh.vessel, (sh.containers || [sh.container]).filter(Boolean).join(', ')].filter(Boolean).map(h).join(' · ') + '</div></div><div class="row">' + riskChip(riskOf(sh)) + (r.error ? '' : '<span class="pill ' + (r.stage === 'đang trên biển' ? 'soon' : r.stage === 'đã tới cảng đến' ? 'done' : 'todo') + '">' + h(r.stage) + '</span>') + '</div></div>' +
      (r.error ? '<p class="bad">' + h(r.error) + '</p>' : '<div class="vsum"><div><span>Cảng đi</span><b>' + h(r.pts[0].name) + '</b></div><div><span>Cảng đến</span><b>' + h(r.pts[r.pts.length - 1].name) + '</b></div><div><span>Quãng đường</span><b>' + r.nm.toLocaleString('vi-VN') + ' hải lý</b></div><div><span>ETD</span><b>' + U.when(sh.cutoffs.etd) + '</b></div><div><span>ETA' + (r.etaEstimated ? ' ước tính' : '') + '</span><b>' + (r.eta ? U.when(r.eta) : 'chưa có') + '</b></div><div><span>Hành trình</span><b>' + Math.round(r.frac * 100) + '%</b></div></div>') + '</section>';
    const nav = '<div class="tabs vtabs" role="tablist">' + tabs.map(([k, l]) => '<button role="tab" aria-selected="' + (vTab === k) + '" class="' + (vTab === k ? 'on' : '') + '" data-act="vTab" data-k="' + k + '">' + l + '</button>').join('') + '</div>';
    let body = '';
    if (vTab === 'info') body = shipCard(sh, false) + closeCard(sh);
    if (vTab === 'plan') body = '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Tiến độ và rủi ro của lô</h2><button class="sm" data-act="simGo" data-id="' + sh.id + '">Thử một sự cố cho lô này</button></div>' + modelHtml(sh, null) + '</section>';
    if (vTab === 'voyage') body = voyageTab(sh, r) + (r.error ? '' : moreVoyage(sh, r));
    if (vTab === 'cont') body = contTab(sh);
    if (vTab === '3d') vTab = 'cont';
    if (vTab === '3d') body = '<section class="card"><h2>Mô hình 3D của lô ' + h(sh.code) + '</h2><p class="hint">Container của lô đứng ở đúng chặng theo tiến độ việc thật: depot, kho khách, bãi cảng, trên tàu. Kéo để xoay, cuộn để phóng to, bấm cảnh có sẵn để đổi góc nhìn. Mô hình minh hoạ, không phải bản đồ cảng thật.</p>' + keepSlot('scene', sh.id + '|' + (v3Stage != null ? 'p' + v3Stage : stageOf(sh)) + '|' + (document.documentElement.dataset.theme)) + '<div class="row" style="margin-top:10px"><button class="pri sm" data-act="v3Play">' + (v3Timer ? 'Dừng' : 'Phát các công đoạn') + '</button><span class="meta" id="v3Note">' + (v3Stage != null ? 'Đang phát: ' + ['Lấy cont rỗng ở depot', 'Đóng hàng tại kho khách', 'Hạ bãi cảng, chờ xếp tàu', 'Đã lên tàu'][v3Stage] : 'Xem container đi từ depot, kho khách, bãi cảng tới lên tàu') + '</span></div></section>';
    if (vTab === 'explain') body = explainTab(sh);
    if (vTab === 'dd') body = ddTab(sh);
    if (vTab === 'mail') body = mailTab(sh);
    return '<div><h1>Lô hàng</h1><p class="sub">Mọi thứ của một lô trên một trang. Đổi lô ở thanh trên cùng, bấm Tất cả lô để xem danh sách.</p></div>' + head + nav + body;
  };
  function voyageTab(sh, r) {
    if (r.error) return '<section class="card"><div class="empty">' + h(r.error) + '</div></section>';
    const w = WX[sh.id], stale = w && now() - w.at > 3 * 3600e3;
    const rows = r.pts.map((p, i) => { const x = w && w.pts[i]; const lv = !w ? 'WAIT' : x.err ? 'ERR' : E.seaLevel(S, x.hs, x.gust); const [lab, cls] = LV[lv]; return '<tr><td><b>' + (i + 1) + '. ' + h(p.name) + '</b><div class="meta">' + (p.kind === 'pol' ? 'cảng đi' : p.kind === 'pod' ? 'cảng đến' : 'điểm trên tuyến') + ' · ' + p.nm.toLocaleString('vi-VN') + ' hải lý</div></td><td>' + (p.eta ? U.when(p.eta) : '') + '</td><td class="num">' + (x && x.hs != null ? x.hs.toFixed(1) + ' m' : '') + '</td><td class="num">' + (x && x.gust != null ? Math.round(x.gust) + ' km/h' : '') + '</td><td><span class="lvl ' + cls + '">' + lab + '</span></td></tr>'; }).join('');
    const worst = w ? r.pts.map((p, i) => [p, w.pts[i]]).filter(([, x]) => !x.err).sort((a, b) => ((b[1].hs || 0) - (a[1].hs || 0)))[0] : null;
    return '<div class="vstack"><section class="card mapcard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Hải trình tham khảo</h2><div class="row"><button class="pri sm" data-act="voyPlay">Mô phỏng hành trình</button><button class="sm" data-act="mapFit">Căn khung</button><button class="sm" data-act="mapLayer">Đổi nền bản đồ</button></div></div>' + keepSlot('map', sh.id + '|' + r.pts.length + '|' + showCape) + '<div class="voyctl"><input type="range" id="voyS" min="0" max="100" value="' + Math.round(r.frac * 100) + '" aria-label="Kéo để xem vị trí tàu theo thời gian"><span id="voyT" class="meta">Kéo thanh hoặc bấm Mô phỏng hành trình để xem tàu đi qua từng điểm và thời tiết tại đó.</span></div><p class="hint">Tuyến đi qua các điểm hành lang hàng hải quen thuộc, chỉ để theo dõi thời tiết và tiến độ, không thay hải đồ dẫn đường. Vị trí tàu tính theo thời gian giữa ETD và ETA.</p></section>' +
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
    try { marine = await get('https://marine-api.open-meteo.com/v1/marine?latitude=' + lat + '&longitude=' + lon + '&hourly=wave_height,wave_period&forecast_days=7&timezone=GMT&timeformat=unixtime'); } catch (e) { errM = e.message; }
    try { wind = await get('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&hourly=wind_gusts_10m&forecast_days=3&timezone=GMT&timeformat=unixtime'); } catch (e) { errW = e.message; }
    WX[sh.id] = { at: now(), pts: r.pts.map((p, i) => { const hs = marine && marine[i] && marine[i].hourly ? max48(marine[i].hourly.wave_height) : null; const gust = wind && wind[i] && wind[i].hourly ? max48(wind[i].hourly.wind_gusts_10m) : null; const hr = marine && marine[i] && marine[i].hourly; return { hs, gust, tp: hr && hr.wave_period ? max48(hr.wave_period) : null, hourly: hr && hr.time ? { t: hr.time.map((x) => x * 1000), v: hr.wave_height } : null, err: errM && errW ? errM : null }; }), err: errM || errW };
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
    const bnd = ll.slice();
    if (showCape) { const rc = E.route(S, sh, { via: 'cape' }); if (!rc.error) { let pv = null; const lc = rc.pts.map((p) => { let lon = p.lon; if (pv != null) { while (lon - pv > 180) lon -= 360; while (lon - pv < -180) lon += 360; } pv = lon; return [p.lat, lon]; }); L.polyline(lc, { color: '#b9a6ff', weight: 3, dashArray: '2 8' }).addTo(map).bindTooltip('Tuyến vòng Mũi Hảo Vọng: ' + rc.nm.toLocaleString('vi-VN') + ' hải lý'); bnd.push(...lc); } }
    map.fitBounds(L.latLngBounds(bnd).pad(0.12));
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
  // ---------- container và đóng hàng ----------
  const needThree = (cb) => { if (window.NhipScene && window.THREE && window.NhipScene.loadPlan) return cb(); const s1 = document.createElement('script'); s1.src = '/vendor/three.min.js'; s1.onload = () => { const s2 = document.createElement('script'); s2.src = '/scene3d.js?v=33'; s2.onload = cb; document.head.appendChild(s2); }; document.head.appendChild(s1); };
  MOUNT.load = (slot) => {
    const sh = pickShip(); if (!sh) return; const lp = E.loadPlan(S, sh);
    const el = document.createElement('div'); el.className = 'v3d lp3d'; slot.replaceWith(el);
    el.innerHTML = '<div class="empty">Đang dựng sơ đồ đóng hàng</div>';
    needThree(() => { el.innerHTML = ''; const ctl = window.NhipScene.loadPlan(el, { L: lp.spec.L, W: lp.spec.W, H: lp.spec.H, boxes: lp.boxes, cogX: lp.boxes.length ? lp.cogX : null }); KEEP.load = { el, sig: slot.dataset.sig, destroy: () => ctl && ctl.destroy(), onShow: () => ctl && ctl.resize() }; });
  };
  function contTab(sh) {
    const lp = E.loadPlan(S, sh), cs = E.lotContainers(S, sh), L0 = sh.load || {}, d0 = E.loadDefaults(S, sh);
    const step = (x, i, cur) => '<li class="' + (x.done ? 'done' : i === cur ? 'cur' : '') + '"><b>' + h(x.label) + '</b><span>' + (x.at ? (x.done ? 'xong ' : 'dự kiến ') + U.when(x.at) : 'chưa có giờ') + (x.who ? ' · ' + h(x.who) : '') + '</span></li>';
    const contCards = cs.map((c) => '<div class="ccard"><div class="row" style="justify-content:space-between"><b class="mono">' + h(c.no) + '</b><span class="lvl ' + (c.iso && c.iso.ok ? 'ok' : 'bad') + '">' + (c.iso ? h(c.iso.why) : '') + '</span></div><div class="meta">' + h(c.ctype) + ' · ' + h(E.CT[c.ctype].name) + ' · loại cont ' + h(c.ctSrc) + '</div><ol class="cstep">' + c.steps.map((x, i) => step(x, i, c.cur)).join('') + '</ol></div>').join('');
    const pctBar = (v, lab, warnAt, badAt) => '<div class="kbar"><div class="row" style="justify-content:space-between"><span>' + lab + '</span><b>' + (v == null ? 'chưa có' : v + '%') + '</b></div><div class="mbar2"><i class="' + (v == null ? '' : v > badAt ? 'bad' : v > warnAt ? 'warn' : 'ok') + '" style="transform:scaleX(' + Math.min(1, (v || 0) / 100) + ')"></i></div></div>';
    const val = (k, dflt) => (L0[k] != null ? L0[k] : dflt != null ? dflt : '');
    return '<div class="vgrid cgrid"><section class="card"><h2>Container của lô</h2><p class="hint">Mỗi cont có chặng riêng: giờ đã xong lấy từ việc thật, giờ dự kiến lấy từ mô hình tiến độ. Số cont được kiểm tra theo chuẩn ISO 6346 để bắt lỗi gõ nhầm trước khi vào SI.</p>' + (contCards || '<div class="empty">Lô chưa có số container.</div>') + '</section>' +
      '<section class="card"><h2>Kế hoạch đóng hàng</h2><p class="hint">Nhịp tính số kiện xếp được, thể tích, tải trọng và trọng tâm theo kích thước lòng cont tham khảo. Số tham khảo, kiểm tra lại trên biển CSC ở cửa cont.</p>' +
      '<div class="form lpf"><label>Loại cont<select id="lpType">' + Object.entries(E.CT).map(([k, v]) => '<option value="' + k + '"' + (k === lp.ctype ? ' selected' : '') + '>' + k + ' · ' + h(v.name) + '</option>').join('') + '</select></label>' +
      '<label>Số kiện<input id="lpPk" inputmode="numeric" value="' + h(val('pkgs', d0.pkgs)) + '"></label><label>Tổng trọng lượng (kg)<input id="lpKg" inputmode="numeric" value="' + h(val('kg', d0.kg)) + '"></label>' +
      '<label>Dài kiện (cm)<input id="lpL" inputmode="numeric" value="' + h(val('l', lp.dims[0])) + '"></label><label>Rộng kiện (cm)<input id="lpW" inputmode="numeric" value="' + h(val('w', lp.dims[1])) + '"></label><label>Cao kiện (cm)<input id="lpH" inputmode="numeric" value="' + h(val('h', lp.dims[2])) + '"></label>' +
      '<label class="ck"><input type="checkbox" id="lpStack"' + (lp.stack ? ' checked' : '') + '>Hàng xếp chồng được</label></div><div class="row"><button class="pri" data-act="lpSave" data-id="' + sh.id + '">Lưu và tính lại</button></div>' +
      (lp.assumed.length ? '<p class="meta">Đang giả định: ' + h(lp.assumed.join('; ')) + '.</p>' : '') +
      '<div class="lpk"><div><span>Xếp được mỗi cont</span><b>' + lp.orient.per + ' kiện</b><em>' + lp.orient.nl + ' theo dài x ' + lp.orient.nw + ' theo rộng x ' + Math.max(1, lp.orient.nh) + ' tầng</em></div><div><span>Cần cho lô</span><b>' + (lp.pkgs || 0) + ' / ' + lp.capacity + '</b><em>' + lp.conts + ' cont, ' + (lp.fits ? 'đủ chỗ' : 'thiếu chỗ') + '</em></div><div><span>VGM ước tính mỗi cont</span><b>' + (lp.vgmEach ? lp.vgmEach.toLocaleString('vi-VN') + ' kg' : 'chưa có') + '</b><em>vỏ ' + lp.spec.tare.toLocaleString('vi-VN') + ' kg + hàng</em></div><div><span>Hàng ở nửa phía trong</span><b>' + lp.frontPct + '%</b><em>nên gần 50%</em></div></div>' +
      pctBar(lp.fillPct, 'Thể tích đã dùng (' + lp.vol + ' / ' + Math.round(lp.spec.cbm * lp.conts) + ' m³)', 95, 100) + pctBar(lp.wPct, 'Tải trọng đã dùng (tối đa ' + (lp.payload * lp.conts).toLocaleString('vi-VN') + ' kg)', 90, 100) +
      '<ul class="cmpw">' + (lp.warn.length ? lp.warn.map((x) => '<li class="' + x.lv + '">' + h(x.text) + '</li>').join('') : '<li class="ok">Đủ chỗ, không quá tải, trọng tâm cân.</li>') + '</ul></section></div>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Sơ đồ xếp hàng 3D trong một cont</h2><span class="meta">Kéo để xoay, cuộn để phóng to. Màu theo tầng, chấm đỏ là trọng tâm, vạch trắng là giữa cont.</span></div>' + keepSlot('load', sh.id + '|' + lp.ctype + '|' + lp.boxes.length + '|' + lp.dims.join('x') + '|' + lp.stack) + '</section>';
  }
  // ---------- chặng nội địa trên bản đồ vệ tinh ----------
  let geoPick = false, showCape = false;
  MOUNT.inland = (slot) => {
    const sh = pickShip(); if (!sh) return; const ip = E.inlandPlan(S, sh);
    const el = document.createElement('div'); el.className = 'vmap imap'; slot.replaceWith(el);
    if (!window.L) { el.innerHTML = '<div class="empty">Chưa tải được thư viện bản đồ.</div>'; return; }
    const map = L.map(el, { scrollWheelZoom: false });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles © Esri, Maxar', maxZoom: 18 }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, opacity: 0.85 }).addTo(map);
    const mk = (p, cls, lab) => L.marker([p.lat, p.lon], { icon: L.divIcon({ className: 'imk ' + cls, html: '<span>' + lab + '</span>', iconSize: [28, 28] }) }).addTo(map).bindTooltip(h(p.name), { direction: 'top' });
    const pts = [ip.depot, ip.ware, ip.port].filter(Boolean);
    mk(ip.depot, 'dep', 'D'); if (ip.ware) mk(ip.ware, 'war', 'K'); mk(ip.port, 'prt', 'C');
    L.polyline(pts.map((p) => [p.lat, p.lon]), { color: '#e0a63a', weight: 4, dashArray: '8 8' }).addTo(map);
    map.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lon])).pad(0.35));
    map.on('click', async (e) => { if (!geoPick) return; geoPick = false; await run({ cmd: 'setGeo', shipmentId: sh.id, vals: { ware: { name: 'Kho ' + (sh.customer || 'khách'), lat: e.latlng.lat, lon: e.latlng.lng } } }, 'Đã đặt vị trí kho khách. Nhịp tính lại quãng đường và giờ xe phải chạy.'); });
    KEEP.inland = { el, sig: slot.dataset.sig, onShow: () => setTimeout(() => map.invalidateSize(), 30), destroy: () => map.remove() };
    setTimeout(() => map.invalidateSize(), 60);
  };
  function moreVoyage(sh, r) {
    const ip = E.inlandPlan(S, sh), lg = ip.legs, al = E.routeAlerts(S, sh, r), cmp = E.compareRoutes(S, sh), w = WX[sh.id];
    const dw = w && w.pts.some((x) => x.hourly) ? E.departWindow(S, sh, w.pts.map((x) => x.hourly)) : null;
    const legTxt = (x, a, b) => x ? '<div><span>' + a + ' → ' + b + '</span><b>' + x.km + ' km</b><em>khoảng ' + x.h + ' giờ chạy</em></div>' : '';
    const ALV = { alert: ['Cảnh báo', 'bad'], warn: ['Chú ý', 'warn'], watch: ['Theo dõi', 'warn'], info: ['Thông tin', 'info'] };
    return '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Chặng xe kéo trên bản đồ vệ tinh</h2><div class="row"><button class="sm" data-act="geoPick">' + (ip.ware ? 'Đổi vị trí kho khách' : 'Đặt vị trí kho khách') + '</button><label class="ck sm"><input type="checkbox" id="geoInner"' + (ip.inner ? ' checked' : '') + '>Kho trong nội đô</label></div></div>' +
      '<p class="hint">D là depot lấy cont rỗng, K là kho khách đóng hàng, C là cảng hạ bãi. Depot gần cảng nhất được chọn tự động, toạ độ chỉ để tham khảo.' + (geoPick ? ' <b>Chạm lên bản đồ để đặt kho khách.</b>' : '') + '</p>' + keepSlot('inland', sh.id + '|' + JSON.stringify(sh.geo || {})) +
      '<div class="lpk">' + legTxt(lg.depotToWare, 'Depot', 'kho') + legTxt(lg.wareToPort, 'Kho', 'cảng') + legTxt(lg.depotToPort, 'Depot', 'cảng') + '<div><span>CY cut-off</span><b>' + U.when(sh.cutoffs.cy) + '</b><em>' + h(ip.port.name) + '</em></div>' + (ip.latestLeave ? '<div class="' + (ip.latestLeave < now() ? 'bad' : '') + '"><span>Xe phải rời kho muộn nhất</span><b>' + U.when(ip.latestLeave) + '</b><em>đã chừa 4 giờ chờ cổng, thủ tục</em></div>' : '') + '</div>' +
      '<ul class="meta">' + ip.notes.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul></section>' +
      '<section class="card"><h2>Những điểm cần lưu ý trên tuyến</h2><p class="hint">Theo vị trí, tháng tàu đi qua và tình hình mới nhất Nhịp biết (12/2026). Kiểm tra lại thông báo của hãng tàu trước khi trả lời khách.</p><div class="ralist">' +
      (al.length ? al.map((a) => '<div class="ra ' + ALV[a.lv][1] + '"><div class="row" style="justify-content:space-between"><b>' + h(a.title) + '</b><span class="lvl ' + ALV[a.lv][1] + '">' + ALV[a.lv][0] + '</span></div><div class="meta">' + h(a.where) + (a.eta ? ' · dự kiến qua ' + U.when(a.eta) : '') + '</div><p>' + h(a.text) + '</p><p class="ract"><b>Nên làm:</b> ' + h(a.act) + '</p>' + (a.src ? '<p class="meta">Nguồn: ' + h(a.src) + '</p>' : '') + '</div>').join('') : '<div class="empty">Không có lưu ý đặc biệt cho tuyến này.</div>') + '</div></section>' +
      (cmp ? '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">So sánh tuyến Suez và vòng Mũi Hảo Vọng</h2><button class="sm" data-act="capeToggle">' + (showCape ? 'Ẩn tuyến vòng trên bản đồ' : 'Hiện tuyến vòng trên bản đồ') + '</button></div><table class="tbl"><thead><tr><th>Tuyến</th><th>Quãng đường</th><th>ETA ước tính</th><th>Hạn giao hàng L/C</th></tr></thead><tbody><tr><td>Qua Biển Đỏ, kênh Suez</td><td>' + cmp.suez.nm.toLocaleString('vi-VN') + ' hải lý</td><td>' + U.when(cmp.suez.eta) + '</td><td rowspan="2">' + (cmp.lc ? U.when(cmp.lc) + '<div class="meta">tính theo ngày tàu chạy, không đổi theo tuyến</div>' : 'chưa nhập') + '</td></tr><tr><td>Vòng Mũi Hảo Vọng</td><td>' + cmp.cape.nm.toLocaleString('vi-VN') + ' hải lý</td><td>' + U.when(cmp.cape.eta) + ' <span class="lvl warn">+' + cmp.extraDays + ' ngày</span></td></tr></tbody></table><p class="meta">' + h(cmp.note) + ' Hàng có hạn giao ở cảng đến, cần lưu kho lạnh hay theo mùa vụ thì báo khách sớm phương án.</p></section>' : '') +
      '<section class="card"><h2>Cửa sổ khởi hành theo sóng</h2>' + (dw ? '<p class="hint">So sánh nếu tàu chạy đúng ETD, lùi 24 giờ hoặc 48 giờ: sóng lớn nhất và số giờ sóng vượt ngưỡng ở các điểm nằm trong tầm dự báo 7 ngày (' + (dw.shifts[0].covered) + '/' + dw.total + ' điểm). Điểm xa hơn 7 ngày chưa có dự báo.</p><table class="tbl"><thead><tr><th>Phương án</th><th>Sóng lớn nhất</th><th>Tại</th><th>Giờ sóng từ 2 m</th><th>Giờ sóng từ 3 m</th></tr></thead><tbody>' + dw.shifts.map((x) => '<tr class="' + (dw.best && dw.best.shift === x.shift ? 'best' : '') + '"><td><b>ETD +' + x.shift + ' giờ</b>' + (dw.best && dw.best.shift === x.shift ? ' <span class="lvl ok">êm nhất</span>' : '') + '</td><td>' + (x.max != null ? x.max.toFixed(1) + ' m' : 'ngoài tầm dự báo') + '</td><td>' + h(x.maxAt || '') + '</td><td>' + x.watchH + '</td><td>' + x.alertH + '</td></tr>').join('') + '</tbody></table><p class="meta">Lịch tàu do hãng tàu quyết. Bảng này giúp trả lời khách khi được hỏi nên chờ hay đi, và chuẩn bị chằng buộc kỹ hơn nếu đi vào sóng lớn.</p>' : '<p class="meta">Bấm Quét thời tiết ở bảng bên trên để Nhịp tải dự báo sóng theo giờ và so sánh ETD +0, +24, +48 giờ.</p>') + '</section>';
  }
  document.addEventListener('change', (e) => { if (e.target.id === 'geoInner') { const sh = pickShip(); if (sh) { e.target.blur(); run({ cmd: 'setGeo', shipmentId: sh.id, vals: { inner: e.target.checked } }, e.target.checked ? 'Kho trong nội đô: xe container chỉ chạy 22:00 tới 06:00' : 'Đã bỏ giới hạn giờ nội đô'); } } });
  // ---------- soạn tin nâng cao ----------
  const CMP = { party: 'customer', purpose: 'update', tone: 'formal', lang: 'vi', channel: 'email', facts: null, text: null, subj: null, instr: '', ai: null, ship: null, warn: null };
  function cmpReset() { CMP.text = null; CMP.subj = null; CMP.ai = null; CMP.warn = null; }
  function mailTab(sh) {
    if (CMP.ship !== sh.id) { CMP.ship = sh.id; cmpReset(); CMP.facts = null; }
    const P = E.COMPOSE[CMP.party], facts = CMP.facts || E.composeDefaults(CMP.party, CMP.purpose);
    const m = mcOf(sh.id), etd = m.anchors && m.anchors.find((a) => a.k === 'etd');
    const base = E.compose(S, sh, { party: CMP.party, purpose: CMP.purpose, tone: CMP.tone, lang: CMP.lang === 'en' ? 'en' : (CMP.lang === 'vi' ? 'vi' : 'en'), channel: CMP.channel, facts, prob: etd && !etd.done ? { etd: etd.p } : null });
    const body = CMP.text != null ? CMP.text : base.body, subj = CMP.subj != null ? CMP.subj : base.subject;
    const warns = CMP.warn || E.lintDraft(body, CMP.party, sh);
    const seg = (key, opts) => '<div class="seg" role="group">' + opts.map(([v, l]) => '<button class="' + (CMP[key] === v ? 'on' : '') + '" data-act="cmpSet" data-k="' + key + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
    const mailto = 'mailto:' + encodeURIComponent(base.to || '') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    return '<section class="card cmp"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Soạn tin</h2><span class="meta">Nhịp soạn từ dữ liệu thật của lô. Bạn đọc lại và tự gửi, Nhịp không gửi tin ra ngoài công ty.</span></div>' +
      '<div class="tabs cmp-party">' + Object.entries(E.COMPOSE).map(([k, v]) => '<button class="' + (CMP.party === k ? 'on' : '') + '" data-act="cmpSet" data-k="party" data-v="' + k + '">' + h(v.label) + '</button>').join('') + '</div>' +
      '<div class="cmpg"><div class="cmpl">' +
        '<label>Mục đích<select id="cmpPurpose">' + Object.entries(P.purposes).map(([k, v]) => '<option value="' + k + '"' + (k === CMP.purpose ? ' selected' : '') + '>' + h(v) + '</option>').join('') + '</select></label>' +
        '<div class="cmpo"><span>Kênh</span>' + seg('channel', [['email', 'Email'], ['zalo', 'Zalo, ngắn']]) + '</div>' +
        '<div class="cmpo"><span>Giọng</span>' + seg('tone', [['formal', 'Trang trọng'], ['friendly', 'Thân thiện']]) + '</div>' +
        '<label>Ngôn ngữ<select id="cmpLang"><option value="vi"' + (CMP.lang === 'vi' ? ' selected' : '') + '>Tiếng Việt</option><option value="en"' + (CMP.lang === 'en' ? ' selected' : '') + '>English</option><option value="zh"' + (CMP.lang === 'zh' ? ' selected' : '') + '>中文 (AI dịch)</option><option value="ko"' + (CMP.lang === 'ko' ? ' selected' : '') + '>한국어 (AI dịch)</option></select></label>' +
        '<fieldset class="cmpf"><legend>Đưa vào tin</legend>' + Object.entries(E.COMPOSE_FACTS).filter(([k]) => !(CMP.party === 'customer' && k === 'cost')).map(([k, l]) => '<label class="ck"><input type="checkbox" data-cmpfact="' + k + '"' + (facts.includes(k) ? ' checked' : '') + '>' + h(l) + '</label>').join('') + '</fieldset>' +
      '</div><div class="cmpr">' +
        (CMP.channel === 'email' ? '<label>Tiêu đề<input id="cmpSubj" value="' + h(subj) + '"></label>' : '') +
        '<label>Nội dung' + (CMP.text != null ? ' <span class="lvl info">' + (CMP.ai ? 'AI đã viết lại, đọc kỹ trước khi gửi' : 'Bạn đã sửa') + '</span>' : '') + '<textarea id="cmpBody" rows="' + (CMP.channel === 'zalo' ? 8 : 15) + '">' + h(body) + '</textarea></label>' +
        '<div class="meta cmpcount" id="cmpCount">' + body.length + ' ký tự' + (CMP.lang === 'zh' || CMP.lang === 'ko' ? ' · Bản này viết bằng tiếng Anh, bấm Viết lại bằng AI để dịch sang ' + (CMP.lang === 'zh' ? '中文' : '한국어') : '') + '</div>' +
        '<ul class="cmpw" id="cmpWarn">' + warnHtml(warns) + '</ul>' +
        '<div class="cmpai"><input id="cmpInstr" placeholder="Yêu cầu cho AI, ví dụ: ngắn hơn, nhấn mạnh hạn chót, xin lỗi vì chậm" value="' + h(CMP.instr) + '"><button data-act="cmpAI" data-id="' + sh.id + '">Viết lại bằng AI</button></div>' +
        '<div class="row"><button class="pri" data-act="cmpCopy">Chép' + (CMP.channel === 'email' ? ' tiêu đề và nội dung' : ' tin Zalo') + '</button>' + (CMP.channel === 'email' ? '<a class="btn" href="' + h(mailto) + '" id="cmpMail">Mở trong ứng dụng email</a>' : '') + '<button data-act="cmpLog" data-id="' + sh.id + '">Ghi vào hồ sơ lô</button>' + (CMP.text != null ? '<button class="ghost" data-act="cmpRedo">Soạn lại từ dữ liệu</button>' : '') + '</div>' +
      '</div></div></section>';
  }
  const warnHtml = (w) => w.length ? w.map((x) => '<li class="' + x.lv + '">' + h(x.text) + '</li>').join('') : '<li class="ok">Không thấy lỗi: có mã lô, không có số tiền với khách, không còn chỗ trống.</li>';
  document.addEventListener('input', (e) => {
    if (e.target.id === 'cmpBody') { CMP.text = e.target.value; const sh = S.shipments.find((x) => x.id === CMP.ship); CMP.warn = E.lintDraft(CMP.text, CMP.party, sh); const w = $('cmpWarn'); if (w) w.innerHTML = warnHtml(CMP.warn); const c = $('cmpCount'); if (c) c.textContent = CMP.text.length + ' ký tự'; const a = $('cmpMail'); if (a) a.href = 'mailto:?subject=' + encodeURIComponent(($('cmpSubj') || {}).value || '') + '&body=' + encodeURIComponent(CMP.text); }
    if (e.target.id === 'cmpSubj') { CMP.subj = e.target.value; }
    if (e.target.id === 'cmpInstr') CMP.instr = e.target.value;
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'cmpPurpose') { CMP.purpose = e.target.value; CMP.facts = null; cmpReset(); e.target.blur(); render(); }
    if (e.target.id === 'cmpLang') { CMP.lang = e.target.value; cmpReset(); e.target.blur(); render(); }
    if (e.target.dataset && e.target.dataset.cmpfact) { const f = CMP.facts || E.composeDefaults(CMP.party, CMP.purpose).slice(); const k = e.target.dataset.cmpfact; CMP.facts = e.target.checked ? [...new Set(f.concat(k))] : f.filter((x) => x !== k); cmpReset(); e.target.blur(); render(); }
  });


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
    goVoyage() { const sh = pickShip(); if (sh) taskShip = sh.id; vTab = 'plan'; location.hash = 'shipments'; render(); },
    simGo(d) { SIM.ship = d.id; SIM.res = null; location.hash = 'incidents'; },
    vTab(d) { vTab = d.k; if (replayTimer) { clearInterval(replayTimer); replayTimer = null; } render(); },
    mailTo(d) { mailTo = +d.i; render(); },
    cmpSet(d) { CMP[d.k] = d.v; if (d.k === 'party') { CMP.purpose = Object.keys(E.COMPOSE[d.v].purposes)[0]; CMP.facts = null; } cmpReset(); render(); },
    cmpRedo() { cmpReset(); render(); },
    cmpCopy() { const t = (CMP.channel === 'email' ? (($('cmpSubj') || {}).value || '') + '\n\n' : '') + (($('cmpBody') || {}).value || ''); try { navigator.clipboard.writeText(t).then(() => banner('Đã chép. Dán vào email hoặc Zalo rồi tự gửi.', 'ok'), () => banner('Trình duyệt chặn chép, bôi đen nội dung rồi Ctrl+C', 'err')); } catch (e) { banner('Trình duyệt chặn chép, bôi đen nội dung rồi Ctrl+C', 'err'); } },
    async cmpLog(d) { await run({ cmd: 'logDraft', shipmentId: d.id, party: CMP.party, subject: (($('cmpSubj') || {}).value) || E.COMPOSE[CMP.party].purposes[CMP.purpose] }, () => 'Đã ghi vào dòng thời gian của lô: đã soạn tin cho ' + E.COMPOSE[CMP.party].label.toLowerCase()); },
    async cmpAI(d) { const b = document.querySelector('[data-act=cmpAI]'); if (b) { b.disabled = true; b.textContent = 'AI đang viết'; } const r = await send({ cmd: 'draftAI', shipmentId: d.id, party: CMP.party, purpose: CMP.purpose, tone: CMP.tone, lang: CMP.lang, channel: CMP.channel, text: ($('cmpBody') || {}).value, instruction: CMP.instr }); const x = r && (r.res || r); if (!x || x.error || !x.text) { if (b) { b.disabled = false; b.textContent = 'Viết lại bằng AI'; } banner((x && x.error) || 'AI chưa viết lại được, bản cũ vẫn giữ nguyên', 'err'); return; } CMP.text = x.text; CMP.ai = true; CMP.warn = x.warnings || null; render(); banner('AI đã viết lại. Đọc kỹ, sửa nếu cần rồi tự gửi.', 'ok'); },
    async wxScan(d) { const sh = S.shipments.find((x) => x.id === d.id); if (sh) { await wxScan(sh); render(); } },
    gPlay(d) { const id = d.id, sl = document.getElementById(id + '-s'); if (!sl) return; if (GT[id]) { clearInterval(GT[id]); GT[id] = null; return; } let v = +sl.value >= 990 ? 0 : +sl.value; GT[id] = setInterval(() => { v = Math.min(1000, v + 8); sl.value = v; gAt(id, v / 1000); if (v >= 1000 || !document.body.contains(sl)) { clearInterval(GT[id]); GT[id] = null; } }, 60); },
    simRun() { SIM.res = E.simulate(S, SIM.ship, SIM.kind, SIM.amount != null ? SIM.amount : E.SIMS[SIM.kind].def); const o = $('simOut'); if (o) o.innerHTML = simResHtml(SIM.res); translate(); },
    simPick(d) { SIM.ship = d.id; SIM.kind = d.k; SIM.amount = null; SIM.res = E.simulate(S, d.id, d.k); render(); setTimeout(() => { const o = $('simOut'); if (o) o.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 50); },
    simClear() { SIM.res = null; render(); },
    async simOpen() { const r = SIM.res; if (!r) return; const def = E.SIMS[r.kind]; await run({ cmd: 'reportIncident', type: def.inc, shipmentId: SIM.ship, text: def.label + ' (' + r.amount + ' ' + r.unit + '), mở từ mô phỏng' }, () => 'Đã mở sự cố thật cho lô. Nhịp báo người liên quan và chờ xác nhận trong 30 phút.'); },
    v3Play() { if (v3Timer) { clearInterval(v3Timer); v3Timer = null; v3Stage = null; render(); return; } v3Stage = 0; render(); v3Timer = setInterval(() => { v3Stage++; if (v3Stage > 3) { clearInterval(v3Timer); v3Timer = null; v3Stage = null; } render(); }, 3200); },
    geoPick() { geoPick = true; render(); banner('Chạm lên bản đồ vệ tinh vào vị trí kho khách', 'ok'); },
    capeToggle() { showCape = !showCape; render(); },
    async lpSave(d) { const v = (id) => ($(id) || {}).value; await run({ cmd: 'setLoad', shipmentId: d.id, vals: { ctype: v('lpType'), pkgs: v('lpPk'), kg: v('lpKg'), l: v('lpL'), w: v('lpW'), h: v('lpH'), stack: !!($('lpStack') || {}).checked } }, 'Đã lưu, Nhịp tính lại kế hoạch đóng hàng'); },
    openLot(d) { taskShip = d.id; vTab = 'info'; location.hash = 'shipments'; render(); window.scrollTo(0, 0); },
    async previewSample(d) { try { const t = await sampleText(d.f); openModal('<div class="row" style="justify-content:space-between"><h2 style="margin:0">' + h(d.f) + '</h2><button data-act="closeModal">Đóng</button></div><p class="meta">Nội dung Nhịp đọc được từ file. Bấm Đọc và lập kế hoạch để Nhịp chuyển nó thành việc.</p><pre class="prev">' + h(String(t).slice(0, 20000)) + '</pre>'); } catch (e) { banner('Không đọc được ' + d.f + ': ' + e.message, 'err'); } },
    async tWaive(d) { if (!confirmInline('Cho việc này làm luôn, không chờ ' + d.dep + '? Chỉ dùng khi bước kia đã làm ngoài Nhịp hoặc không còn cần.')) return; await run({ cmd: 'taskAction', id: openTaskId, action: 'waive', value: d.dep }, (r) => r && r.opened && r.opened.length ? 'Đã mở ' + r.opened.join(', ') + ' và nhắn người làm' : 'Đã bỏ điều kiện ' + d.dep + (r && r.left && r.left.length ? ', vẫn chờ ' + r.left.join(', ') : '')); },
    async tReopen() { const why = prompt('Lý do mở lại (người làm sẽ thấy):', ''); if (why === null) return; await run({ cmd: 'taskAction', id: openTaskId, action: 'reopen', value: why }, (r) => 'Đã mở lại và báo người làm' + (r && r.warn ? '. ' + r.warn : '')); },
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
      if (k === 'm1voy') { const s0 = pickShip(); if (s0) taskShip = s0.id; vTab = 'voyage'; location.hash = 'shipments'; return; }
      if (k === 'm1trust' || k === 'm3tests') { location.hash = 'settings'; setTimeout(() => { ACT.runTests(); const t = document.querySelector('.tt'); if (t) t.scrollIntoView({ block: 'center' }); }, 400); return; }
      if (k === 'm2inc') { location.hash = 'incidents'; return; }
      if (k === 'm2replay') { vTab = 'explain'; location.hash = 'shipments'; setTimeout(() => ACT.replayPlay(), 400); return; }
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
    if (page === 'voyage') { page = 'shipments'; const s0 = pickShip(); if (s0 && (!taskShip || taskShip === 'all' || taskShip === 'none')) taskShip = s0.id; try { history.replaceState(null, '', '#shipments'); } catch (e) { /* bỏ qua */ } }
    _r2();
    if (!S) return;
    paintTopbar();
    const v = $('view');
    if (v) v.querySelectorAll('[data-go=demo],[data-go=trust]').forEach((b) => b.remove());
    if (page === 'overview' && v) { const g = v.querySelector('.hero h1'); if (g && /^Chào /.test(g.textContent)) { g.textContent = 'Tổng quan'; g.className = 'sr'; } }
    if (page === 'overview' && v && !v.querySelector('.cmdc')) { const hero = v.querySelector('.hero'); if (hero) hero.insertAdjacentHTML('afterend', heroHtml()); else v.insertAdjacentHTML('afterbegin', heroHtml()); }
    if (page === 'settings' && v && !v.querySelector('.tt,.trustbox')) v.insertAdjacentHTML('beforeend', '<div class="trustbox">' + trustHtml() + '</div>');
    if (page === 'incidents' && v && !v.querySelector('.simx')) { const h1 = v.querySelector('h1'); const box = h1 && h1.parentElement && h1.parentElement.parentElement === v ? h1.parentElement : null; (box || v.firstElementChild || v).insertAdjacentHTML(box ? 'afterend' : 'afterbegin', simPanel()); }
    if (page === 'incidents' && v) {
      const hs = [...v.querySelectorAll(':scope > section.card > h2')];
      const list = hs.find((x) => /^Sự cố \(/.test(x.textContent)), flow = hs.find((x) => /^Quy trình khi phát hiện lỗi/.test(x.textContent)), simx = v.querySelector('.simx');
      if (flow && list) flow.parentElement.remove();
      if (list && simx && list.parentElement.nextElementSibling !== simx) list.parentElement.after(simx);
      v.querySelectorAll('.projgrid').forEach((g) => { if (g.firstElementChild && g.firstElementChild.querySelector('svg')) g.firstElementChild.remove(); g.classList.add('one'); });
    }
    if (page === 'incidents' && v && !v.querySelector('.incx')) { const h1 = v.querySelector('h1'); const box = h1 && h1.parentElement && h1.parentElement.parentElement === v ? h1.parentElement : null; (box || v.firstElementChild || v).insertAdjacentHTML(box ? 'afterend' : 'afterbegin', incPanel()); }
    restoreKeeps();
    navGroups();
    translate();
  };
  // lệnh mở màn hình bằng lời cho trợ lý (gõ hoặc nói)
  window.NhipUI = (q) => {
    const n = U.norm(q);
    const go = (hash, ans, after) => { if (hash === 'shipments') { const s0 = pickShip(); if (s0) taskShip = s0.id; } location.hash = hash; if (after) setTimeout(after, 350); return { answer: ans, by: 'data' }; };
    if (/^(mo|xem|chuyen|di toi|mo trang)\b/.test(n) || /^(demo|chay kiem thu|kiem thu)/.test(n)) {
      if (/ban do|hai trinh|thoi tiet/.test(n)) { vTab = 'voyage'; return go('shipments', 'Đã mở Hải trình và thời tiết của lô đang chọn.'); }
      if (/3d|ba chieu|mo hinh/.test(n)) { vTab = 'cont'; return go('shipments', 'Đã mở Container và đóng hàng 3D của lô.'); }
      if (/giai trinh|phat lai|replay/.test(n)) { vTab = 'explain'; return go('shipments', 'Đã mở Giải trình và phát lại.'); }
      if (/dem|det|l\/?c|luu cont/.test(n)) { vTab = 'dd'; return go('shipments', 'Đã mở DEM/DET và L/C.'); }
      if (/soan|email|4 ben/.test(n)) { vTab = 'mail'; return go('shipments', 'Đã mở Soạn tin 4 bên.'); }
      if (/kiem thu|kiem chung|test/.test(n)) return go('settings', 'Đã mở Cài đặt, phần Kiểm chứng, và chạy 12 kiểm thử.', () => { ACT.runTests(); const t = document.querySelector('.tt'); if (t) t.scrollIntoView({ block: 'center' }); });
      if (/su co/.test(n)) return go('incidents', 'Đã mở Ứng phó sự cố.');
      if (/ban nop/.test(n)) return go('outputs', 'Đã mở Bản nộp.');
      if (/cong viec|viec/.test(n)) return go('tasks', 'Đã mở Công việc.');
    }
    return null;
  };

  // ---------- 17. Mạng lưới vận chuyển: dữ liệu bản đồ lấy từ lô, việc, sự cố thật ----------
  const CUTL = { si: 'Cut-off SI', vgm: 'Cut-off VGM', cy: 'CY cut-off', etd: 'Tàu chạy (ETD)' };
  const shortPort = (n) => String(n || '').replace(/\s*\([A-Z]{5}\)$/, '');
  function lotStatus(sh, ts, inc) {
    const now0 = now(), open = ts.filter((t) => OPEN.includes(t.status));
    if (sh.status === 'closed' || (ts.length && !open.length)) return 'done';
    const broke = open.some((t) => t.anchor && sh.cutoffs[t.anchor] && sh.cutoffs[t.anchor] < now0);
    if (inc || broke) return 'crit';
    const rk = riskOf(sh);
    if (rk.level === 'Cao' || rk.level === 'Trung bình' || open.some((t) => t.status === 'blocked' || isLate(t))) return 'risk';
    if (open.some((t) => t.status === 'accepted')) return 'proc';
    return 'ok';
  }
  function netData() {
    const now0 = now();
    return S.shipments.filter((sh) => sh.status !== 'cancelled').map((sh) => {
      let r; try { r = E.route(S, sh); } catch (e) { r = { error: e.message }; }
      if (!r || r.error) return { id: sh.id, code: sh.code, error: (r && r.error) || 'Không dựng được tuyến', pts: [] };
      const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
      const inc = (S.incidents || []).find((i) => i.shipmentId === sh.id && i.status !== 'closed');
      const nx = Object.keys(CUTL).map((k) => [k, sh.cutoffs[k]]).filter(([, t]) => t && t > now0).sort((a, b) => a[1] - b[1])[0];
      const open = ts.filter((t) => OPEN.includes(t.status)).sort((a, b) => a.due - b.due);
      const bl = ts.find((t) => t.status === 'blocked');
      const status = lotStatus(sh, ts, inc);
      const sailing = r.stage === 'đang trên biển';
      return {
        id: sh.id, code: sh.code, status, customer: sh.customer || '', vessel: sh.vessel || '',
        pts: r.pts.map((p) => ({ lat: p.lat, lon: p.lon, name: p.name, short: shortPort(p.name), code: p.kind === 'pol' ? r.pc : p.kind === 'pod' ? r.dc : '' })),
        polName: shortPort(r.pts[0].name), podName: shortPort(r.pts[r.pts.length - 1].name), pc: r.pc, dc: r.dc,
        progress: { done: ts.filter((t) => t.status === 'done').length, total: ts.length },
        next: nx ? { k: nx[0], label: CUTL[nx[0]], when: U.when(nx[1]), left: U.dur(nx[1] - now0).replace(/^còn /, ''), at: nx[1] } : null,
        block: bl ? bl.code + ': ' + (bl.blockReason || bl.title) : '',
        pic: open[0] ? person(open[0].personId).name + ' (' + open[0].code + ')' : '',
        stage: r.stage, eta: r.eta ? U.when(r.eta) : '', etaEstimated: r.etaEstimated, sailed: sailing || r.frac >= 1 ? r.frac : 0,
        pos: sailing ? r.pos : null,
        incident: inc ? (inc.code ? inc.code + ' ' : '') + (inc.label || '') : '', incAt: inc ? (sailing ? r.pos : r.pts[0]) : null,
        risk: riskOf(sh)
      };
    });
  }
  const ST_ORDER = { crit: 0, risk: 1, proc: 2, ok: 3, done: 4 };
  const stChip = (st) => '<span class="stc st-' + st + '">' + NhipNetLabel(st) + '</span>';
  const NhipNetLabel = (st) => ({ ok: 'Đúng tiến độ', proc: 'Đang xử lý', risk: 'Có rủi ro', crit: 'Nghiêm trọng', done: 'Đã xong' }[st] || st);
  const netLegend = () => '<div class="nleg">' + ['ok', 'proc', 'risk', 'crit', 'done'].map((k) => '<span class="st-' + k + '"><i></i>' + NhipNetLabel(k) + '</span>').join('') + '<span class="nleg-n">Nét đứt: tuyến dự kiến theo lịch tàu. Chấm tròn: vị trí ước tính, không phải AIS.</span></div>';
  let netMode = lsGet('nhipNetMode') === '3d' ? '3d' : '2d', netSt = 'all', netQ = '', netSel = null, netPort = null;
  const netFilter = (ls) => ls.filter((l) => (netSt === 'all' || l.status === netSt) && (!netQ || U.norm([l.code, l.polName, l.podName, l.pc, l.dc, l.customer, l.vessel].join(' ')).includes(U.norm(netQ))));
  function mountNet(key, compact) {
    return (slot) => {
      const el = document.createElement('div'); el.className = 'netbox' + (compact ? ' compact' : ''); slot.replaceWith(el);
      if (!window.NhipNet) { el.innerHTML = '<div class="empty">Chưa tải được bản đồ.</div>'; return; }
      const api = NhipNet.mount(el, {
        mode: netMode, compact, selected: netSel,
        onOpen: (id) => ACT.openLot({ id }),
        onHover: (id) => document.querySelectorAll('[data-netrow]').forEach((r) => r.classList.toggle('hov', r.dataset.netrow === id)),
        onPort: compact ? null : (p, ls) => { netPort = { p, ids: ls.map((l) => l.id) }; netSel = null; paintNetSide(); }
      });
      const data = compact ? netData() : netFilter(netData());
      api.update(data);
      KEEP[key] = { el, sig: slot.dataset.sig, api, onShow: () => setTimeout(() => api.resize(), 30), destroy: () => api.destroy() };
    };
  }
  MOUNT.net = mountNet('net', true);
  MOUNT.netfull = mountNet('netfull', false);

  // bảng bên phải Tổng quan: chỉ những thứ cần làm ngay
  function towerRail(ls) {
    const now0 = now();
    const inc = (S.incidents || []).filter((i) => i.status !== 'closed');
    const cuts = ls.filter((l) => l.next && l.status !== 'done').sort((a, b) => a.next.at - b.next.at);
    const blocked = S.tasks.filter((t) => t.status === 'blocked');
    const pend = S.approvals.filter((a) => a.status === 'pending');
    const load = S.people.map((p) => [p, S.tasks.filter((t) => t.personId === p.id && OPEN.includes(t.status)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const max = Math.max(1, ...load.map(([, n]) => n));
    const sec = (title, body, go) => '<div class="rail-s"><h3>' + title + (go ? '<button class="link" data-go="' + go + '">Xem hết</button>' : '') + '</h3>' + body + '</div>';
    return '<aside class="rail">' +
      sec('Sự cố đang mở', inc.length ? inc.slice(0, 3).map((i) => { const sh = S.shipments.find((x) => x.id === i.shipmentId); return '<div class="rail-i crit"><b>' + h(i.code || 'Sự cố') + '</b> ' + h(i.label || '') + (sh ? ' <span class="code">' + h(sh.code) + '</span>' : '') + '</div>'; }).join('') : '<p class="meta">Không có sự cố mở.</p>', inc.length ? 'incidents' : '') +
      sec('Mốc sắp tới', cuts.length ? cuts.slice(0, 3).map((l) => '<div class="rail-i ' + (l.next.at - now0 < 12 * 36e5 ? 'warn' : '') + '"><span class="code">' + h(l.code) + '</span> ' + h(l.next.label) + '<span class="rail-t"><time>' + h(l.next.when) + '</time> · còn ' + h(l.next.left) + '</span></div>').join('') : '<p class="meta">Không còn mốc nào phía trước.</p>') +
      sec('Việc đang bị chặn', blocked.length ? blocked.slice(0, 3).map((t) => '<button class="rail-i warn rail-b" data-task="' + t.id + '"><span class="code">' + t.code + '</span> ' + h(t.title) + '<span class="rail-t">' + h(t.blockReason || '') + '</span></button>').join('') : '<p class="meta">Không có việc bị chặn.</p>') +
      sec('Chờ bạn quyết', pend.length ? '<p><b>' + pend.length + '</b> mục: ' + Object.entries(pend.reduce((a, x) => { const k = APK[x.kind] || 'Khác'; a[k] = (a[k] || 0) + 1; return a; }, {})).map(([k, n]) => n + ' ' + k.toLowerCase()).join(', ') + '</p>' : '<p class="meta">Không có gì chờ duyệt.</p>', pend.length ? 'overview' : '') +
      sec('Tải việc theo người', load.length ? load.map(([p, n]) => '<div class="rail-l"><span>' + h(p.name) + '</span><i style="--w:' + Math.round(n / max * 100) + '%"></i><b>' + n + '</b></div>').join('') : '<p class="meta">Chưa có việc mở.</p>', 'people') +
      '</aside>';
  }
  const APK = { customer: 'Tin cho khách', blocked: 'Việc vướng', extend: 'Xin gia hạn', issue: 'Báo vấn đề sau khi xong', review: 'Bản nộp cần duyệt', plan: 'Kế hoạch', cost: 'Chi phí', handoff: 'Bàn giao', reschedule: 'Đổi mốc' };
  function towerHtml() {
    const ls = netData().filter((l) => !l.error);
    const live = ls.filter((l) => l.status !== 'done').sort((a, b) => ST_ORDER[a.status] - ST_ORDER[b.status]);
    const counts = ls.reduce((a, l) => { a[l.status] = (a[l.status] || 0) + 1; return a; }, {});
    return '<section class="card ctower"><div class="ct-h"><h2>Mạng lưới đang chạy</h2><div class="row">' + ['crit', 'risk', 'proc', 'ok', 'done'].filter((k) => counts[k]).map((k) => '<span class="stc st-' + k + '">' + counts[k] + ' ' + NhipNetLabel(k).toLowerCase() + '</span>').join('') + '<span class="seg" role="group" aria-label="Kiểu bản đồ"><button class="' + (netMode === '2d' ? 'on' : '') + '" data-act="netMode" data-m="2d" aria-pressed="' + (netMode === '2d') + '">Phẳng</button><button class="' + (netMode === '3d' ? 'on' : '') + '" data-act="netMode" data-m="3d" aria-pressed="' + (netMode === '3d') + '">Địa cầu</button></span><button class="sm" data-go="network">Mở toàn màn hình</button></div></div>' +
      '<div class="ct-g"><div class="ct-map">' + keepSlot('net', 'ov') + netLegend() + '</div>' + towerRail(ls) + '</div>' +
      (live.length ? '<div class="ct-lots">' + live.map((l) => '<button class="ct-lot st-' + l.status + '" data-netrow="' + l.id + '" data-act="openLot" data-id="' + l.id + '"><span class="code">' + h(l.code) + '</span><span>' + h(l.polName) + ' → ' + h(l.podName) + '</span><small>' + (l.next ? h(l.next.label) + ' còn ' + h(l.next.left) : h(l.stage)) + '</small>' + stChip(l.status) + '</button>').join('') + '</div>' : '') +
      '</section>';
  }

  // trang riêng: bộ lọc, danh sách, bản đồ lớn, khung chi tiết
  VIEWS.network = () => {
    const all = netData(), ls = netFilter(all.filter((l) => !l.error)), bad = all.filter((l) => l.error);
    const counts = all.reduce((a, l) => { if (!l.error) a[l.status] = (a[l.status] || 0) + 1; return a; }, {});
    return '<div class="nethead"><div><h1>Mạng lưới vận chuyển</h1><p class="sub">Mọi lô trên một bản đồ, tô màu theo tiến độ việc và sự cố thật. Rê chuột vào tuyến để xem nhanh, bấm để mở hồ sơ lô.</p></div>' +
      '<div class="row"><span class="seg" role="group" aria-label="Kiểu bản đồ"><button class="' + (netMode === '2d' ? 'on' : '') + '" data-act="netMode" data-m="2d" aria-pressed="' + (netMode === '2d') + '">Bản đồ phẳng</button><button class="' + (netMode === '3d' ? 'on' : '') + '" data-act="netMode" data-m="3d" aria-pressed="' + (netMode === '3d') + '">Địa cầu 3D</button></span></div></div>' +
      '<div class="netbar"><div class="chips" role="group" aria-label="Lọc theo trạng thái">' + [['all', 'Tất cả', all.filter((l) => !l.error).length]].concat(['crit', 'risk', 'proc', 'ok', 'done'].map((k) => [k, NhipNetLabel(k), counts[k] || 0])).map(([k, lab, n]) => '<button class="chip' + (netSt === k ? ' on' : '') + (k !== 'all' ? ' st-' + k : '') + '" data-act="netSt" data-k="' + k + '" aria-pressed="' + (netSt === k) + '">' + lab + ' <b>' + n + '</b></button>').join('') + '</div>' +
      '<label class="netq"><span class="sr">Tìm lô</span><input id="netQ" type="search" placeholder="Tìm mã lô, cảng, khách, tàu" value="' + h(netQ) + '" autocomplete="off"></label></div>' +
      (bad.length ? '<div class="banner warn">' + bad.map((l) => 'Lô ' + h(l.code) + ' chưa vẽ được tuyến: ' + h(l.error)).join('<br>') + '</div>' : '') +
      '<div class="netgrid"><div class="netlist" aria-label="Danh sách lô">' + (ls.length ? ls.slice().sort((a, b) => ST_ORDER[a.status] - ST_ORDER[b.status]).map((l) => '<button class="nrow st-' + l.status + (netSel === l.id ? ' on' : '') + '" data-netrow="' + l.id + '" data-act="netPick" data-id="' + l.id + '"><span class="nrow-h"><span class="code">' + h(l.code) + '</span>' + stChip(l.status) + '</span><span>' + h(l.polName) + ' → ' + h(l.podName) + '</span><small>' + l.progress.done + '/' + l.progress.total + ' việc · ' + (l.next ? h(l.next.label) + ' còn ' + h(l.next.left) : h(l.stage)) + '</small></button>').join('') : '<p class="meta" style="padding:12px">Không có lô nào khớp bộ lọc.</p>') + '</div>' +
      '<div class="netmap">' + keepSlot('netfull', 'page') + netLegend() + '</div><aside class="netside" id="netSide">' + netSideHtml(all) + '</aside></div>';
  };
  function netSideHtml(all) {
    all = all || netData();
    if (netPort) {
      const ls = all.filter((l) => netPort.ids.includes(l.id)), p = netPort.p;
      return '<div class="ns-h"><h2>' + h(p.name) + '</h2><button class="link" data-act="netClear">Đóng</button></div><p class="meta">Mã UN/LOCODE ' + h(p.code || 'chưa rõ') + ' · ' + p.lat.toFixed(2) + ', ' + p.lon.toFixed(2) + '</p><h3>' + ls.length + ' lô qua cảng này</h3>' + ls.map((l) => '<button class="nrow st-' + l.status + '" data-act="netPick" data-id="' + l.id + '"><span class="nrow-h"><span class="code">' + h(l.code) + '</span>' + stChip(l.status) + '</span><span>' + (l.pc === p.code ? 'Cảng đi' : 'Cảng đến') + (l.next ? ' · ' + h(l.next.label) + ' <time>' + h(l.next.when) + '</time>' : '') + '</span></button>').join('');
    }
    const l = all.find((x) => x.id === netSel);
    if (!l) return '<div class="ns-empty"><h2>Chọn một lô</h2><p class="meta">Bấm vào tuyến trên bản đồ, vào cảng, hoặc chọn trong danh sách để xem chi tiết.</p></div>';
    const row = (k, v) => v ? '<div class="ns-r"><span>' + k + '</span><b>' + v + '</b></div>' : '';
    const sh = S.shipments.find((x) => x.id === l.id);
    return '<div class="ns-h"><h2><span class="code">' + h(l.code) + '</span></h2>' + stChip(l.status) + '</div><p>' + h(l.polName) + ' → ' + h(l.podName) + (l.vessel ? ' · tàu ' + h(l.vessel) : '') + '</p>' +
      row('Khách', h(l.customer)) + row('Tiến độ việc', l.progress.done + '/' + l.progress.total + ' việc xong') + row('Mốc kế tiếp', l.next ? h(l.next.label) + ', <time>' + h(l.next.when) + '</time> (còn ' + h(l.next.left) + ')' : 'không còn mốc') + row('Đang chặn', h(l.block)) + row('Phụ trách việc gần nhất', h(l.pic)) + row('Hải trình', h(l.stage) + (l.eta ? ', ETA <time>' + h(l.eta) + '</time> ' + (l.etaEstimated ? '(Nhịp ước tính)' : '(hãng tàu báo)') : '')) + row('Sự cố', h(l.incident)) +
      (l.risk && l.risk.items && l.risk.items.length ? '<h3>Vì sao ' + (l.status === 'crit' || l.status === 'risk' ? 'cần chú ý' : 'đang theo dõi') + '</h3><ul class="ns-why">' + l.risk.items.slice(0, 4).map((x) => '<li>' + h(x.why) + '</li>').join('') + '</ul>' : '') +
      '<p class="hint">Tuyến vẽ theo các điểm hàng hải trên lịch tàu. Vị trí tàu là ước tính theo ETD và ETA, Nhịp không nhận dữ liệu AIS.</p>' +
      '<div class="row"><button class="pri" data-act="openLot" data-id="' + l.id + '">Mở hồ sơ lô</button>' + (l.incident ? '<button data-go="incidents">Xem sự cố</button>' : '') + '</div>' + (sh ? '' : '');
  }
  function paintNetSide() { const el = $('netSide'); if (el) el.innerHTML = netSideHtml(); document.querySelectorAll('.netlist .nrow').forEach((r) => r.classList.toggle('on', r.dataset.netrow === netSel)); }
  function netRefresh(refit) { const k = KEEP.netfull; if (k && k.api) k.api.update(netFilter(netData()), { refit }); }
  Object.assign(ACT, {
    netMode(d) { netMode = d.m === '3d' ? '3d' : '2d'; lsSet('nhipNetMode', netMode); ['net', 'netfull'].forEach((k) => KEEP[k] && KEEP[k].api && KEEP[k].api.setMode(netMode)); document.querySelectorAll('[data-act=netMode]').forEach((b) => { const on = b.dataset.m === netMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); },
    netSt(d) { netSt = d.k; render(); netRefresh(true); },
    netPick(d) { netSel = d.id; netPort = null; paintNetSide(); const k = KEEP.netfull; if (k && k.api) { k.api.focus(d.id); k.api.highlight(d.id); } },
    netClear() { netSel = null; netPort = null; paintNetSide(); }
  });
  let netQT = 0;
  document.addEventListener('input', (e) => { if (e.target.id !== 'netQ') return; netQ = e.target.value; clearTimeout(netQT); netQT = setTimeout(() => { netRefresh(true); const ls = netFilter(netData()); document.querySelectorAll('.netlist .nrow').forEach((r) => { r.hidden = !ls.some((l) => l.id === r.dataset.netrow); }); }, 160); });
  document.addEventListener('mouseover', (e) => { const r = e.target.closest && e.target.closest('[data-netrow]'); const id = r ? r.dataset.netrow : null; ['net', 'netfull'].forEach((k) => KEEP[k] && KEEP[k].api && KEEP[k].api.highlight(id)); });
  const _rNet = render;
  render = function () {
    _rNet.apply(this, arguments);
    try {
      const v = $('view'); if (!v || !S) return;
      if (page === 'overview' && !v.querySelector('.ctower')) {
        // bản đồ lên đầu trang, khung điều phối và số liệu xuống dưới
        v.insertAdjacentHTML('afterbegin', towerHtml());
        restoreKeeps();
      }
      const k = page === 'overview' ? KEEP.net : page === 'network' ? KEEP.netfull : null;
      if (k && k.api) k.api.update(page === 'overview' ? netData() : netFilter(netData()));
    } catch (e) { console.warn('[Nhịp] lỗi vẽ bản đồ mạng lưới', e); }
  };

  // ---------- 18. Chờ bạn quyết: nhóm theo loại, có ngữ cảnh lô, việc, người ----------
  const APG = [
    ['plan', 'Kế hoạch giao việc', 'Nhịp đã lập từ file, chờ bạn duyệt rồi mới nhắn đội.'],
    ['issue', 'Báo vấn đề sau khi việc đã xong', 'Việc vẫn giữ trạng thái Xong. Mở lại trong ngăn việc nếu cần làm lại.'],
    ['blocked', 'Việc đang vướng', 'Người làm báo kẹt. Xử lý nguyên nhân rồi bấm Đã xử lý.'],
    ['extend', 'Xin gia hạn', 'Duyệt thì hạn mới áp dụng và Nhịp báo người làm.'],
    ['away', 'Bàn giao khi vắng', 'Duyệt thì việc chuyển cho người thay.'],
    ['review', 'Bản nộp cần duyệt', 'Kiểm tra file người làm nộp.'],
    ['customer', 'Tin gửi khách', 'Nhịp soạn sẵn, không tự nhắn khách. Bạn duyệt, chép và tự gửi.'],
    ['cost', 'Chi phí ngoài báo giá', 'Nhịp không tự chấp nhận chi phí.'],
    ['cancelShip', 'Huỷ lô', 'Xác nhận trước khi Nhịp huỷ các việc của lô.']
  ];
  const _apprHtml = approvalsHtml;
  approvalsHtml = function () {
    const all = S.approvals, pend = all.filter((a) => a.status === 'pending');
    if (!pend.length) return _apprHtml();
    const known = APG.map((g) => g[0]);
    const groups = APG.map(([k, lab, why]) => [lab, why, pend.filter((a) => a.kind === k)]).concat([['Khác', '', pend.filter((a) => !known.includes(a.kind))]]).filter((g) => g[2].length);
    const ctx = (a) => { const t = a.taskId && S.tasks.find((x) => x.id === a.taskId); const sh = (t && S.shipments.find((x) => x.id === t.shipmentId)) || (a.shipmentId && S.shipments.find((x) => x.id === a.shipmentId)); return [sh ? 'Lô <span class="code">' + h(sh.code) + '</span>' : '', t ? 'việc <span class="code">' + t.code + '</span> của ' + h(person(t.personId).name) : '', a.at ? '<time>' + U.stamp(a.at) + '</time>' : ''].filter(Boolean).join(' · '); };
    let out = '';
    try {
      out = groups.map(([lab, why, items]) => '<div class="apg"><h3>' + lab + ' <b>' + items.length + '</b></h3>' + (why ? '<p class="meta">' + why + '</p>' : '') + items.slice().reverse().map((a) => { S.approvals = [a]; const c = ctx(a); return _apprHtml().replace('<div class="appr">', '<div class="appr ap-' + h(a.kind) + '">' + (c ? '<div class="apctx">' + c + '</div>' : '')); }).join('') + '</div>').join('');
    } finally { S.approvals = all; }
    return out;
  };

  // ---------- 19. Nhật ký: ghi rõ ai làm (người, quy tắc, AI, kết nối, lỗi) ----------
  const SRC = { user: 'Người dùng', rule: 'Quy tắc tự động', ai: 'AI', integ: 'Kết nối Zalo, email', error: 'Lỗi' };
  const srcOf = (l) => {
    if (l.kind === 'error' || /không gửi được|thất bại|lỗi kết nối/i.test(l.text || '')) return 'error';
    if (['agent', 'ask', 'draft'].includes(l.kind) || l.ai || /\bGemini\b|\bAI\b/.test(l.text || '')) return 'ai';
    if (['send', 'reply', 'digest', 'email', 'webhook'].includes(l.kind)) return 'integ';
    if (['approve', 'settings', 'people', 'reassign', 'accept', 'done', 'submit', 'blocked', 'progress', 'cost', 'review', 'cancel'].includes(l.kind)) return 'user';
    return 'rule';
  };
  VIEWS.log = () => {
    const tabs = Object.assign({ all: 'Tất cả' }, SRC);
    if (!tabs[logTab]) logTab = 'all';
    const list = S.log.filter((l) => logTab === 'all' || srcOf(l) === logTab).slice().reverse();
    const n = S.log.reduce((a, l) => { const k = srcOf(l); a[k] = (a[k] || 0) + 1; return a; }, {});
    const row = (l) => { const k = srcOf(l); return evHtml(l).replace('<time>', '<span class="src src-' + k + '">' + SRC[k] + '</span><time>'); };
    return '<div><h1>Nhật ký</h1><p class="sub">Mọi việc Nhịp đã đọc, quyết định và gửi. Mỗi dòng ghi nguồn: người bấm hoặc nhắn, quy tắc tự động, AI đọc hiểu, kết nối Zalo hoặc email, và lỗi.</p></div><section class="card"><div class="row" style="justify-content:space-between"><div class="tabs">' + Object.entries(tabs).map(([k, l]) => '<button class="' + (logTab === k ? 'on' : '') + '" data-act="ltab" data-k="' + k + '">' + l + (k !== 'all' ? ' <b>' + (n[k] || 0) + '</b>' : '') + '</button>').join('') + '</div><div class="row"><button class="sm" data-act="exportCsv">Xuất CSV</button><button class="sm" data-act="exportJson">Sao lưu toàn bộ</button><label class="sm" style="font-size:13px"><input type="file" id="importFile" accept=".json" style="display:none"><button class="sm" data-act="importPick">Khôi phục</button></label></div></div><div class="feed">' + (list.slice(0, 400).map(row).join('') || '<div class="empty">Chưa có.</div>') + '</div>' + (list.length > 400 ? '<p class="meta">Hiện 400 dòng mới nhất trên ' + list.length + '. Xuất CSV để xem đủ.</p>' : '') + '</section>';
  };
  // quay lại tab thì lấy trạng thái mới ngay, không chờ nhịp 15 giây
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && window.nhipAuthed) send({ cmd: 'pump' }); });
  if (window.nhipReady) window.nhipReady.then(() => setTimeout(() => { if (S) render(); }, 50));
})();
