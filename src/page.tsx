import { useEffect, useRef, useState } from "react";
import { Activity, Box, Check, ChevronDown, CirclePlay, Code2, Compass, Copy, Crosshair, Expand, Layers3, Map, Menu, MessageSquare, Radar, Route, ScanLine, Send, Sparkles, X } from "lucide-react";
import OpeningJourney from "./opening-journey";

const media = `${import.meta.env.BASE_URL}media/`;
const guestbookApi = import.meta.env.VITE_GUESTBOOK_API_URL || "https://sweeplab-ros2-exploration.shaoniu74.chatgpt.site/api/messages";
const openingSeenKey = "sweeplab-opening-seen-v1";
const robotModelImage = "robot-model-v2.png";
const films = [
  { id: "movement", title: "让模型真正动起来", tag: "Gazebo · 运动测试", duration: "00:59", text: "自定义运动插件接收速度指令，让麦克纳姆轮底盘在仿真环境中移动。" },
  { id: "navigation", title: "一个目标，一条可行路径", tag: "Nav2 · 选点导航", duration: "06:23", text: "在地图上指定目标，由全局规划与局部控制配合完成到点导航。" },
  { id: "mapping-2d", title: "把未知一点点变成地图", tag: "二维 · 自主探索", duration: "02:38", text: "持续寻找已知与未知的交界，选择探索目标，逐步扩展二维栅格地图。" },
  { id: "mapping-3d", title: "从平面之外观察空间", tag: "三维 · 早期实验记录", duration: "05:13", text: "保留的 FAST-LIO 三维建图实验影像，用于展示另一条技术探索路线。" },
];
const stages = [
  { title: "搭建机器人的身体", short: "模型设计", en: "ROBOT MODEL", image: robotModelImage, icon: Box, text: "从 URDF 的连杆、关节和坐标关系开始，把 STL 零件装配成可视化机器人。移除与清扫主题无关的机械臂，保留底盘、轮组和传感器。", result: "有外观，也有物理边界", note: "STL 负责呈现细节，简化碰撞体负责稳定仿真；二者需要分别配置。", details: ["URDF + STL 结构", "麦克纳姆轮底盘", "独立的视觉与碰撞模型"] },
  { title: "先造一间简单的房间", short: "测试环境", en: "TEST WORLD", image: "world.png", icon: Map, text: "先把环境难度控制住：约 10 × 10 米的封闭场地，交错的隔墙形成 S 形通道，再加入圆柱障碍物。这样更容易定位运动、感知和规划中的问题。", result: "一个能重复测试的起点", note: "当前地图用于验证基本链路。家具、多房间和动态行人将逐步加入。", details: ["Gazebo 三维场景", "S 形通道与静态障碍", "可复现的测试条件"] },
  { title: "从静态模型到可控运动", short: "运动仿真", en: "MAKE IT MOVE", film: "movement", icon: Activity, text: "在 Gazebo 中加入自定义底盘插件，接收 /cmd_vel，将速度误差转换为力和力矩，并发布里程计与坐标变换。先手动驾驶，再让导航系统接管。", result: "速度指令可以变成实际的仿真运动", note: "当前通过底盘力控制近似运动，尚未逐个模拟麦克纳姆轮滚子的完整接触动力学。", details: ["/cmd_vel 速度控制", "/odom 与 TF 发布", "限速与加速度约束"] },
  { title: "让机器人看见周围", short: "传感器接入", en: "SENSE THE SPACE", image: "lidar.png", icon: Radar, text: "加入 16 线激光雷达，生成周围障碍的三维点云，再投影为二维扫描数据。检查传感器朝向、安装高度和坐标变换，让机器人看到的空间与场景一致。", result: "点云成为建图与避障的输入", note: "模型还提供 IMU 仿真数据；当前默认探索链路没有启用 IMU 融合。摄像头暂保留为模型与坐标占位。", details: ["360° 激光雷达", "20 Hz 点云更新", "IMU 数据与传感器坐标"] },
  { title: "把感知接入建图与导航", short: "建图导航", en: "MAP & NAVIGATE", film: "navigation", icon: Route, text: "二维扫描与仿真位姿共同更新占据栅格地图；Nav2 使用地图和实时点云，完成全局路径规划、局部避障与速度控制。在 RViz 中选一个点，小车就有了目的地。", result: "从“能移动”走向“能到达”", note: "当前主线以 Gazebo 的理想位姿作为定位基准，先验证建图与导航的配合。", details: ["在线占据栅格地图", "Navfn / Dijkstra 规划", "DWB + Rotation Shim 控制"] },
  { title: "把下一个目标交给机器人", short: "自主探索", en: "EXPLORE ON ITS OWN", film: "mapping-2d", icon: Compass, text: "从地图中找出自由空间与未知空间的边界，聚类后评价探索价值，挑选安全的目标交给 Nav2。机器人到达后继续寻找下一处未知，让建图形成闭环。", result: "自动探索建图已跑通", note: "“看过一片区域”并不意味着“清扫过这片区域”。下一阶段会单独记录清洁覆盖状态。", details: ["Frontier 边界搜索", "距离与信息收益评价", "目标管理与导航状态检查"] },
];
const flow = [
  { title: "感知环境", code: "/points · /scan", icon: Radar, detail: "雷达点云分成两路：一路投影成 LaserScan，供二维地图更新；另一路直接进入 Nav2 障碍层，保留高度信息。" },
  { title: "更新地图", code: "/map · OccupancyGrid", icon: Layers3, detail: "以已知的仿真位姿变换扫描，沿激光射线更新自由与占据证据，生成 0.05 m 分辨率的栅格地图。30 × 30 m 是画布尺寸，实际测试场地约 10 × 10 m。" },
  { title: "选择未知", code: "Frontier · NavigateToPose", icon: Compass, detail: "搜索可达自由空间边缘，聚类边界点，以距离代价和区域收益挑选目标，再把目标发送给 Nav2。当前策略先完成目标，再评估下一处边界。" },
  { title: "规划与执行", code: "Nav2 · /cmd_vel", icon: Route, detail: "Navfn 使用 Dijkstra 搜索全局路径；DWB 对候选局部轨迹评分，配合 Rotation Shim 和速度平滑器生成控制指令，底盘运动后继续感知。" },
];
type Method = { title: string; tag: string; text: string; key: string; why?: string; plan?: string };
const methods: Method[] = [
  { title: "占据栅格建图", tag: "当前使用", text: "把空间划成小格子。激光穿过的格子积累“空闲”证据，击中端点积累“占据”证据；结合概率更新与阈值判断，形成能用于导航的二维地图。", key: "环境表示 · 概率证据" },
  { title: "Frontier 自主探索", tag: "当前使用", text: "不预先指定全部路线，而是寻找已知自由区域与未知区域的交界。通过搜索、聚类与代价评价，决定下一步去哪儿，让新观测推动地图增长。", key: "搜索 · 启发式决策" },
  { title: "Nav2 导航框架", tag: "当前使用", text: "把任务组织成规划、控制和恢复等环节。本项目使用 Navfn 的 Dijkstra 全局搜索，DWB 局部轨迹评价，并由行为树协调导航过程。", key: "路径规划 · 局部控制" },
  {
    title: "SLAM / SLAM Toolbox", tag: "已有配置 · 计划接入",
    text: "SLAM 同时估计“我在哪里”和“环境是什么样”。SLAM Toolbox 通过二维激光匹配、位姿图优化与回环处理，联合更新位姿和地图。",
    why: "当前由 Gazebo 提供位姿，先验证建图、导航与探索闭环。工作区保留了二维 SLAM 入口，尚未接入默认探索并完成回归。",
    plan: "定位升级时，优先验证二维 SLAM Toolbox，逐步以传感器估计替代真值定位；把 Gazebo 位姿用于对照，评估漂移、回环与地图一致性。",
    key: "同步定位与建图",
  },
  {
    title: "FAST-LIO 与 ICP", tag: "已有实验 · 计划接入",
    text: "FAST-LIO 融合激光与 IMU，提供里程计和三维建图；ICP 通过点云配准估计相对位姿，可用于已有点云地图上的定位。",
    why: "早期仿真曾出现位姿漂移与坐标变换冲突，需要单独排查。项目现有 ICP 定位路线还依赖预先建立的点云地图。",
    plan: "后续针对三维任务，先校验雷达与 IMU 的时间同步、外参和数据质量，再重新接入 FAST-LIO；建立点云地图后，验证 ICP 配准与重定位。",
    key: "激光惯性里程计 · 点云配准",
  },
  {
    title: "AMCL 粒子滤波定位", tag: "后续接入评估",
    text: "在已有静态地图上，用一组粒子表示机器人可能的位置，再根据运动与激光观测更新权重，估计机器人位姿。",
    why: "当前正在从零生成地图，位姿由 Gazebo 提供，暂未启用 AMCL 的已有地图定位路线。",
    plan: "完成建图并保存地图后，接入并评估 AMCL 的重复导航方案，测试初始定位、定位恢复，以及多次任务中的定位稳定性。",
    key: "已知地图定位 · 概率估计",
  },
];
const difficulties = [
  { title: "为什么模型好看，却不一定跑得稳？", body: "复杂 STL 很适合展示，但不适合直接承担全部碰撞计算。这里将视觉与碰撞几何分开，并检查质量、惯性、传感器安装位置和底盘边界。建模完成只是起点，物理参数同样决定运动表现。" },
  { title: "为什么小车会偏离路径、突然旋转？", body: "排查发现，仿真时间戳、TF 与导航数据更新共同影响控制。修复中改用 Gazebo 物理时间发布里程计，让代价地图直接处理原始点云，并增加导航数据超时保护。修复针对已观察到的控制问题，不代表高速建图重影已经全面解决。" },
  { title: "为什么探索目标选得远，还频繁变化？", body: "边界评价中曾把已是米的距离再次乘以地图分辨率，使距离惩罚被低估。修正量纲后，让探索器完成当前目标再选择下一个，并对超时无进展进行处理，减少无意义的目标切换。" },
  { title: "雷达看见的，为什么不一定是有效障碍？", body: "地面、自身结构与传感器近场会影响观测。需要依据安装位置配置有效高度与距离，检查点云到扫描的投影，并统一传感器坐标。建图输入和导航避障输入也可以使用不同的数据形式。" },
  { title: "启动成功了，为什么导航仍停在原地？", body: "进程存在不等于导航链路就绪。曾遇到生命周期通信未完成的问题，后通过调整 Fast DDS 传输配置恢复启动。调试时还要检查节点激活状态、话题更新和 TF，而不是只看 Gazebo 中的小车。" },
];
const roadmaps = [
  { icon: ScanLine, label: "下一阶段重点", title: "从地图探索，到真正清扫", text: "加入清扫宽度与已清洁栅格，规划往复式覆盖路线，对漏扫区域补扫，完成后返回起点。", targets: ["区分可见区域与清洁区域", "统计覆盖率、重复率、用时与路程", "与随机游走基线对比"] },
  { icon: Crosshair, label: "稳定性改进", title: "解释并减少地图重影", text: "针对速度升高、转角增大时的重影与偏折，分开排查时间同步、扫描运动畸变、外参与定位误差。", targets: ["设计不同速度与转速的对照实验", "评估地图一致性与定位漂移", "验证补偿或融合方法的效果"] },
  { icon: Sparkles, label: "感知能力拓展", title: "让摄像头开始参与任务", text: "从当前的模型占位走向真实图像输入，逐步尝试 RGB / 深度感知、障碍分类或地面目标识别。", targets: ["接入并校验图像话题", "探索视觉辅助障碍理解", "评估识别结果对清扫的帮助"] },
  { icon: Map, label: "更接近真实环境", title: "走进多房间与动态场景", text: "将简单场地扩展为带家具、多房间、窄门与动态行人的环境，观察导航和避障在变化中的表现。", targets: ["增加场景复杂度与重复试验", "记录任务成功率与安全距离", "测试动态障碍出现后的恢复"] },
];
type Film = typeof films[number];
type Message = { id: string; name: string; category: string; body: string; createdAt: string };
const categories = ["清扫策略", "建图定位", "视觉感知", "场景与避障", "其他建议"];

function RobotModelDiagram() {
  return <figure className="model-diagram">
    <svg viewBox="0 0 640 460" role="img" aria-label="新机器人模型传感器标注：中央灰色圆柱为仿真激光雷达，前部红色长方体为摄像头。">
      <image href={`${media}${robotModelImage}`} x="-145" y="-155" width="881.5" height="680" />
      <g className="sensor-leaders" fill="none" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M287 152 L365 106 H412" stroke="#a8efca" />
        <path d="M77 107 L126 54 H185" stroke="#f2d18b" />
      </g>
      <g className="sensor-points" stroke="#303030" strokeWidth="3">
        <circle cx="287" cy="152" r="6" fill="#a8efca" />
        <circle cx="77" cy="107" r="6" fill="#f2d18b" />
      </g>
      <g className="sensor-callout" transform="translate(420 82)">
        <text fill="#c5f6db" fontSize="17" fontWeight="600">仿真激光雷达</text>
        <text y="24" fill="#a3b6ad" fontSize="13">灰色圆柱 · lidar_link</text>
      </g>
      <g className="sensor-callout" transform="translate(193 27)">
        <text fill="#f6dfb0" fontSize="17" fontWeight="600">摄像头</text>
        <text y="24" fill="#bcaf94" fontSize="13">红色长方体 · camera_link</text>
      </g>
    </svg>
    <figcaption className="sensor-legend">
      <span><i className="sensor-swatch sim" /><span>灰色圆柱<strong>仿真激光雷达</strong></span></span>
      <span><i className="sensor-swatch camera" /><span>红色长方体<strong>摄像头</strong></span></span>
    </figcaption>
    <p className="sensor-note">摄像头功能待接入；当前建图与避障由激光雷达提供感知。</p>
  </figure>;
}

function Guestbook() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState(false);
  const [body, setBody] = useState("");
  async function load(offset = 0) {
    setLoading(true); setLoadError("");
    try {
      const res = await fetch(`${guestbookApi}?offset=${offset}`, { cache: "no-store" });
      if (!res.ok) throw new Error("留言暂时无法加载，请稍后重试。");
      const data = await res.json() as {messages: Message[]; hasMore: boolean};
      setMessages(prev => offset ? [...prev, ...data.messages] : data.messages); setHasMore(data.hasMore);
    } catch (e) { setLoadError(e instanceof Error ? e.message : "加载失败"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSending(true); setNotice(""); setSuccess(false);
    const form = event.currentTarget; const data = new FormData(form);
    try {
      const res = await fetch(guestbookApi, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(data)) });
      const result = await res.json() as {error?: string};
      if (!res.ok) throw new Error(result.error || "发送失败，请稍后重试。");
      setSuccess(true); setNotice("建议已发布，谢谢你参与这次探索。"); form.reset(); setBody(""); await load();
    } catch (e) { setNotice(e instanceof Error ? e.message : "发送失败"); }
    finally { setSending(false); }
  }
  return <section id="guestbook" className="guestbook section-pad">
    <div className="container guest-grid">
      <div className="guest-intro"><p className="eyebrow mint">一起把它做得更好 · OPEN NOTEBOOK</p><h2>下一个好想法，<br />也许来自你。</h2><p>你会先改进哪一部分？欢迎留下问题、建议，或分享你的机器人项目经验。</p><span className="public-note"><MessageSquare size={16} /> 留言公开展示，所有访客可见</span>
        <form onSubmit={submit} className="message-form">
          <div className="form-row"><label>你的称呼<span className="optional">（选填）</span><input name="name" maxLength={24} placeholder="匿名访客" autoComplete="nickname" /></label><label>建议方向<span className="select-wrap"><select name="category">{categories.map(c => <option key={c}>{c}</option>)}</select><ChevronDown size={16} /></span></label></div>
          <label>想说的话<textarea name="body" value={body} onChange={e => setBody(e.target.value)} required minLength={2} maxLength={1000} rows={4} placeholder="例如：可以尝试用往复式路径规划，再记录哪些地方还没有清扫……" /></label>
          <div className="honeypot" aria-hidden="true"><label>网站<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <div className="form-bottom"><span>{body.length} / 1000</span><button className="btn btn-mint" type="submit" disabled={sending}><Send size={17} />{sending ? "正在发布…" : "发布建议"}</button></div>
          <p role="status" className={`form-notice ${success ? "success" : ""}`}>{notice}</p>
        </form>
      </div>
      <div className="message-wall"><div className="wall-head"><h3>访客手记</h3><span>最新留言</span></div>
        {messages.length === 0 && !loading && !loadError && <div className="empty-note"><MessageSquare size={30} /><h4>第一条建议，等你写下</h4><p>这个项目还在成长。你的观察会让下一步更清晰。</p></div>}
        {messages.map(m => <article className="visitor-message" key={m.id}><div className="visitor-meta"><span className="avatar">{m.name.slice(0, 1)}</span><strong>{m.name}</strong><span className="message-category">{m.category}</span></div><p>{m.body}</p><time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</time></article>)}
        {loading && <p className="wall-status" role="status">正在翻开访客手记…</p>}
        {loadError && <div className="wall-status" role="alert"><p>{loadError}</p><button onClick={() => void load()} className="text-button">重新加载</button></div>}
        {hasMore && !loading && <button className="btn btn-outline" onClick={() => void load(messages.length)}>阅读更早的留言</button>}
      </div>
    </div>
  </section>;
}

export default function Home() {
  const [opening, setOpening] = useState(true);
  const [stage, setStage] = useState(0);
  const [node, setNode] = useState(0);
  const [film, setFilm] = useState<Film | null>(null);
  const [image, setImage] = useState<{src: string; title: string} | null>(null);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const stageRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const main = useRef<HTMLElement>(null);
  const enteredFromOpening = useRef(false);
  const selected = stages[stage];
  const overlay = film || image;
  useEffect(() => {
    function syncOpening() {
      const hash = window.location.hash;
      if (hash === "#intro") { setOpening(true); return; }
      let seen = false;
      try { seen = sessionStorage.getItem(openingSeenKey) === "true"; } catch { /* The opening remains available when storage is blocked. */ }
      if (seen || hash) setOpening(false);
    }
    syncOpening();
    window.addEventListener("hashchange", syncOpening);
    return () => window.removeEventListener("hashchange", syncOpening);
  }, []);
  useEffect(() => {
    if (opening) return;
    const frame = requestAnimationFrame(() => {
      if (enteredFromOpening.current) {
        window.scrollTo({ top: 0, behavior: "instant" });
        main.current?.focus({ preventScroll: true });
        enteredFromOpening.current = false;
      } else if (window.location.hash && window.location.hash !== "#intro") {
        let target = window.location.hash.slice(1);
        try { target = decodeURIComponent(target); } catch { /* Ignore malformed fragment encoding. */ }
        document.getElementById(target)?.scrollIntoView();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [opening]);
  useEffect(() => {
    if (overlay) { dialog.current?.showModal(); document.body.style.overflow = "hidden"; }
    else { dialog.current?.close(); document.body.style.overflow = ""; }
    return () => { document.body.style.overflow = ""; };
  }, [overlay]);
  function close() { player.current?.pause(); setFilm(null); setImage(null); }
  function enterProject() {
    try { sessionStorage.setItem(openingSeenKey, "true"); } catch { /* Continue without session persistence. */ }
    if (window.location.hash) history.replaceState(history.state, "", window.location.pathname + window.location.search);
    enteredFromOpening.current = true;
    setOpening(false);
  }
  function replayOpening() {
    close();
    setMenu(false);
    setOpening(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function copy() {
    try { await navigator.clipboard.writeText("source /opt/ros/humble/setup.bash\nsource ~/ros2_ws/install/setup.bash\nros2 launch car_chassis exploration.launch.py"); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    catch { setCopied(false); }
  }
  if (opening) return <OpeningJourney onComplete={enterProject} />;
  return <>
    <a href="#main" className="skip-link">跳到正文</a>
    <header className="site-header"><div className="container nav-inner"><a className="brand" href="#"><span className="brand-icon"><ScanLine size={23} /></span><span>循迹<span className="brand-en">SWEEPLAB</span></span></a><nav className={menu ? "nav open" : "nav"} aria-label="主导航">{[["journey", "探索历程"], ["methods", "方法与架构"], ["films", "实验影像"], ["roadmap", "下一步"]].map(([id, name]) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>{name}</a>)}<a href="#guestbook" className="nav-guest" onClick={() => setMenu(false)}><MessageSquare size={16} /> 留下建议</a></nav><button className="menu-toggle" aria-label={menu ? "关闭导航" : "打开导航"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button></div></header>
    <main id="main" ref={main} tabIndex={-1}>
      <section className="hero"><div className="hero-grid-bg" /><div className="container hero-grid"><div className="hero-copy"><p className="eyebrow"><span className="live-dot" /> 人工智能概论 · 课程项目</p><h1>先认识空间，<br />再认真<span>清扫。</span></h1><p className="hero-desc">一台扫地机器人的探索起点。<br />从搭建数字模型，到自主寻找未知，<br className="desktop-break" />让小车一步步学会理解并走遍它的世界。</p><div className="hero-buttons"><a href="#films" className="btn btn-dark"><CirclePlay size={19} />观看实验演示</a><a href="#journey" className="btn btn-light">阅读探索历程</a></div><button type="button" className="opening-replay" onClick={replayOpening}><CirclePlay size={17} />重看开场：从模型到自主探索</button><div className="hero-stack"><span>ROS 2 Humble</span><span>Gazebo</span><span>Nav2</span></div></div>
        <div className="robot-panel"><div className="panel-top"><span><span className="live-dot" /> SIMULATION / 仿真原型</span><button onClick={() => setImage({ src: robotModelImage, title: "URDF + STL 机器人模型" })} aria-label="放大查看机器人模型"><Expand size={18} /></button></div><RobotModelDiagram /><div className="panel-bottom"><span>URDF + STL</span><span>从实验室平台，走向清扫任务</span></div></div>
      </div><div className="container milestone-strip"><div><span className="status-check"><Check size={15} /></span><span>自主探索建图<strong>已实现</strong></span></div><div><span className="status-check"><Check size={15} /></span><span>地图选点导航<strong>已实现</strong></span></div><div><span className="status-next"><ScanLine size={17} /></span><span>全域覆盖清扫<strong className="next">下一阶段</strong></span></div></div></section>

      <section id="journey" className="journey section-pad"><div className="container"><div className="section-heading"><div><p className="eyebrow">THE BUILD JOURNAL · 探索历程</p><h2>从一个模型，<br />到一次自主出发。</h2></div><p>每一步都在回答一个具体问题：<br />它是什么、怎样移动、如何感知，以及下一步去哪里。</p></div>
        <div className="stage-tabs" role="tablist" aria-label="探索阶段">{stages.map((s, i) => <button key={s.short} ref={el => { stageRefs.current[i] = el; }} role="tab" id={`tab-${i}`} aria-controls="stage-panel" aria-selected={stage === i} tabIndex={stage === i ? 0 : -1} className={stage === i ? "active" : ""} onClick={() => setStage(i)} onKeyDown={e => { if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) { e.preventDefault(); const n = e.key === "Home" ? 0 : e.key === "End" ? stages.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + stages.length) % stages.length; setStage(n); stageRefs.current[n]?.focus(); } }}><s.icon size={20} /><span>{s.short}</span></button>)}</div>
        <div id="stage-panel" role="tabpanel" aria-labelledby={`tab-${stage}`} className="stage-panel" key={stage}><div className={`stage-visual ${stage === 0 ? "model-stage" : ""}`}><img src={`${media}${selected.image || `${selected.film}-poster.jpg`}`} alt={selected.title} loading="lazy" />{selected.film ? <button className="stage-play" onClick={() => setFilm(films.find(f => f.id === selected.film)!)}><CirclePlay size={28} />观看本阶段演示</button> : <button className="expand-media" onClick={() => setImage({src: selected.image!, title: selected.title})} aria-label="放大阶段图片"><Expand size={19} /></button>}</div><div className="stage-copy"><p className="eyebrow">{selected.en}</p><h3>{selected.title}</h3><p>{selected.text}</p><div className="stage-tags">{selected.details.map(d => <span key={d}>{d}</span>)}</div><div className="stage-result"><Check size={18} /><strong>{selected.result}</strong></div><p className="stage-note">{selected.note}</p></div></div>
      </div></section>
      <section id="methods" className="architecture section-pad"><div className="container"><div className="section-heading"><div><p className="eyebrow mint">UNDER THE HOOD · 方法与架构</p><h2>看见、理解、决策、行动。<br /><span>让数据形成一个闭环。</span></h2></div><p>这份项目里的“智能”，来自环境表示、<br />搜索决策与自主导航的协作。</p></div>
        <div className="flow-grid">{flow.map((f, i) => <button className={`flow-node ${node === i ? "active" : ""}`} key={f.title} onClick={() => setNode(i)} aria-pressed={node === i}><f.icon size={26} /><h3>{f.title}</h3><code>{f.code}</code><span className="flow-line" aria-hidden="true" /></button>)}</div><div className="flow-detail" aria-live="polite"><span>链路解读</span><p>{flow[node].detail}</p></div><div className="baseline-note"><Crosshair size={24} /><div><h3>先建立可靠的仿真基线，再挑战真实定位误差。</h3><p>当前默认自动探索从 Gazebo 获取理想位姿，使用在线栅格建图与 Nav2。它验证了探索闭环，但尚不能等同于在未知位姿下完成的完整 SLAM。SLAM Toolbox、FAST-LIO 与 AMCL 的角色在下方分别说明。</p></div></div>
      </div></section>
      <section id="toolkit" className="methods section-pad"><div className="container">
        <div className="section-heading compact"><div><p className="eyebrow">THE TOOLKIT · 技术方法</p><h2>这些名字，各自解决什么问题？</h2></div><p>说明各方法的作用、当前取舍与后续接入计划。</p></div>
        <aside className="toolkit-context" aria-labelledby="toolkit-context-title">
          <h3 id="toolkit-context-title">为什么当前没有启用 SLAM，也能边导航边建图？</h3>
          <p>SLAM 同时解决“我在哪里”和“环境是什么样”。当前默认探索由 <strong>Gazebo 提供机器人真实位姿</strong>，雷达观测仍用于逐步生成地图，因此可以先验证建图、导航与自主探索的配合。</p>
          <p>当前采用的是<strong>已知位姿下的二维占据栅格在线建图</strong>：Nav2 使用持续更新的地图与实时点云导航避障，Frontier 选择下一处探索目标。后续将逐步接入基于传感器的定位方案，并与当前真值基线对照评估。</p>
        </aside>
        <div className="method-grid">{methods.map((m, i) => <article key={m.title} className={`method-card${m.why ? " method-card-planned" : ""}`}>
          <div className="method-card-top"><span className={`method-tag ${i > 2 ? "muted-tag" : ""}`}>{m.tag}</span><Code2 size={18} /></div>
          <h3>{m.title}</h3><p>{m.text}</p>
          {m.why && <dl className="method-details">
            <div><dt>当前为何未启用</dt><dd>{m.why}</dd></div>
            <div className="method-plan"><dt>后续接入计划</dt><dd>{m.plan}</dd></div>
          </dl>}
          <span className="method-key">{m.key}</span>
        </article>)}</div>
        <p className="toolkit-plan-note">定位方案将按二维建图、三维任务和已知地图重复导航分别验证，再按任务选择。上述接入计划尚未在默认探索链路中完成。</p>
        <div className="source-note">方法参考：<a href="https://docs.nav2.org/" target="_blank" rel="noreferrer">Nav2 官方文档</a><a href="https://github.com/SteveMacenski/slam_toolbox" target="_blank" rel="noreferrer">SLAM Toolbox</a><a href="https://github.com/hku-mars/FAST_LIO" target="_blank" rel="noreferrer">FAST-LIO 项目</a> · 具体启用情况以本项目当前仿真配置为准</div>
      </div></section>
      <section id="films" className="films section-pad"><div className="container"><div className="section-heading"><div><p className="eyebrow">IN MOTION · 实验影像</p><h2>把过程，放进画面里。</h2></div><p>来自项目的实际仿真录屏。<br />点击画面播放，可使用播放器全屏查看。</p></div><div className="film-grid">{films.map(f => <article className="film-card" key={f.id}><button className="film-cover" onClick={() => setFilm(f)} aria-label={`播放：${f.title}`}><img src={`${media}${f.id}-poster.jpg`} alt={f.title} loading="lazy" /><span className="film-play"><CirclePlay size={34} /></span><span className="duration">{f.duration}</span></button><div className="film-caption"><span>{f.tag}</span><h3>{f.title}</h3><p>{f.text}</p></div></article>)}</div></div></section>
      <section className="lessons section-pad"><div className="container lessons-grid"><div className="lessons-intro"><p className="eyebrow">DEBUGGING NOTES · 工程难点</p><h2>真正花时间的，<br />是把细节接对。</h2><p>算法之外，坐标、时间、量纲和数据是否新鲜，同样决定机器人能否稳定工作。</p><div className="regression"><span className="regression-label">一次修复后的工程回归</span><div className="regression-stats"><div><strong>5<span>个</span></strong><span>导航目标成功</span></div><div><strong>4.1<span>cm</span></strong><span>路径距离 P95</span></div></div><p>184 秒仿真测试，目标取消数为 0。路径距离指采样位姿到当时全局路径的距离；仅代表本轮回归，不是全场景成功率或清扫覆盖率。</p></div></div><div className="accordion">{difficulties.map(d => <details key={d.title}><summary>{d.title}<ChevronDown size={19} /></summary><p>{d.body}</p></details>)}</div></div></section>
      <section id="roadmap" className="roadmap section-pad"><div className="container"><div className="section-heading"><div><p className="eyebrow">WHAT COMES NEXT · 改进目标</p><h2>探索是起点。<br />清扫，才是目的地。</h2></div><p>现阶段跑通“建图与到点导航”。<br />接下来，让它完成一个可衡量的清洁任务。</p></div><div className="roadmap-grid">{roadmaps.map(r => <article key={r.title}><div className="roadmap-icon"><r.icon size={26} /></div><span className="roadmap-label">{r.label}</span><h3>{r.title}</h3><p>{r.text}</p><ul>{r.targets.map(t => <li key={t}>{t}</li>)}</ul></article>)}</div><div className="north-star"><ScanLine size={30} /><p>最终目标<strong>在仿真中自主建立地图，并完成环境的覆盖清扫。</strong></p><span>感知空间 · 自主决策 · 评价结果</span></div></div></section>
      <section className="reproduce"><div className="container reproduce-grid"><div><p className="eyebrow">BACK TO THE WORKSPACE</p><h3>汇报之外，回到终端继续探索。</h3><p>在已配置的 ROS 2 Humble 工作区启动当前自动探索。</p></div><div className="code-block"><button onClick={copy} aria-label="复制自动探索启动命令">{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? "已复制" : "复制"}</button><pre><code><span>source</span> /opt/ros/humble/setup.bash{"\n"}<span>source</span> ~/ros2_ws/install/setup.bash{"\n"}<span>ros2 launch</span> car_chassis exploration.launch.py</code></pre></div></div></section>
      <Guestbook />
    </main>
    <footer><div className="container footer-inner"><a className="brand" href="#"><span className="brand-icon"><ScanLine size={21} /></span><span>循迹<span className="brand-en">SWEEPLAB</span></span></a><p>人工智能概论 · 扫地机器人仿真项目<br /><span>记录每一步探索，也为下一步留出空间。</span></p><a href="#main">回到顶部</a></div></footer>
    <dialog ref={dialog} className="media-dialog" aria-labelledby="media-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}><div className="dialog-head"><h2 id="media-title">{film?.title || image?.title}</h2><button onClick={close} aria-label="关闭媒体窗口"><X size={24} /></button></div>{film && <video ref={player} key={film.id} controls autoPlay playsInline preload="metadata" poster={`${media}${film.id}-poster.jpg`}><source src={`${media}${film.id}.mp4`} type="video/mp4" />浏览器无法播放此视频，请<a href={`${media}${film.id}.mp4`}>下载视频</a>观看。</video>}{image && (image.src === robotModelImage ? <RobotModelDiagram /> : <img src={`${media}${image.src}`} alt={image.title} />)}<p className="dialog-caption">{film?.text || "项目实际模型与仿真截图"}</p></dialog>
  </>;
}
