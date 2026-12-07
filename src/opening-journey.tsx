import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Compass, Layers3, Map, Pause, Play, Radar, ScanLine, VolumeX } from "lucide-react";
import "./opening-journey.css";

const mediaRoot = `${import.meta.env.BASE_URL}media/`;

const chapters = [
  {
    id: "model",
    label: "模型",
    eyebrow: "THE FIRST PIECE",
    title: ["一开始，", "只有一个模型。"],
    description: "最初收到的是一份 URDF。它写下零件、关节与坐标；把 STL 装配起来，机器人有了清晰的身体。",
    capability: "从零件，到一辆车",
    image: "chassis-original.png",
    alt: "最初的纯底盘 URDF 模型，包含底盘与四个麦克纳姆轮",
    caption: "最初的纯底盘 URDF 模型：底盘与四个麦克纳姆轮。",
    sceneLabel: "结构与坐标",
    next: "搭建它的世界",
    icon: Box,
  },
  {
    id: "world",
    label: "场景",
    eyebrow: "A WORLD TO ENTER",
    title: ["然后，", "给它一个世界。"],
    description: "围墙、通道，还有需要绕过的障碍。把模型放进 Gazebo，重力与碰撞让这个世界有了真实的规则。",
    capability: "从模型，到物理仿真",
    image: "world.png",
    alt: "Gazebo 中由围墙、交错隔墙和圆柱障碍组成的测试场地俯视图",
    caption: "约 10 × 10 米的测试场地，让每一次实验都能重新开始。",
    sceneLabel: "重力与碰撞",
    next: "让模型动起来",
    icon: Map,
  },
  {
    id: "movement",
    label: "运动",
    eyebrow: "MAKE IT MOVE",
    title: ["一次指令，", "迈出第一步。"],
    description: "为底盘接上运动控制。前进、横移、转弯，速度指令变成力与力矩，静止的模型开始回应我们的操作。",
    capability: "从静止，到可控运动",
    video: "movement.mp4",
    poster: "movement-poster.jpg",
    startAt: 7,
    alt: "项目实际录屏：通过键盘速度指令控制小车在 Gazebo 场景中运动",
    caption: "真实运动测试录屏 · 先由人驾驶，确认它能稳定行动。",
    sceneLabel: "手动驾驶",
    next: "为它接上感知",
    icon: ScanLine,
  },
  {
    id: "sensing",
    label: "感知",
    eyebrow: "SEE THE UNSEEN",
    title: ["四周的空间，", "开始被看见。"],
    description: "接上虚拟激光雷达。墙面与障碍化成一簇簇点云，周围的空间第一次成为机器人可以使用的观测。",
    capability: "从行动，到感知环境",
    image: "lidar.png",
    alt: "虚拟激光雷达观测到的彩色点云，清晰呈现墙面与圆柱障碍",
    caption: "16 线、360° 激光观测，为建图与避障提供输入。",
    sceneLabel: "点云观测",
    next: "把观测变成地图",
    icon: Radar,
  },
  {
    id: "mapping",
    label: "导航",
    eyebrow: "MAKE SENSE OF SPACE",
    title: ["看见之后，", "找到前进的路。"],
    description: "把扫描累积成地图，再选一个目的地。导航系统规划路径、避开障碍，让小车从“能移动”走向“能到达”。",
    capability: "从观测，到建图与导航",
    video: "mapping-2d.mp4",
    poster: "mapping-2d-poster.jpg",
    startAt: 36,
    alt: "当前二维建图录屏：RViz 地图、导航路径与 Gazebo 中的小车运动同时展示",
    caption: "当前以 Gazebo 提供的已知位姿为基准，验证建图与导航的配合。",
    sceneLabel: "地图与路径",
    next: "把下一步交给它",
    icon: Layers3,
  },
  {
    id: "exploration",
    label: "探索",
    eyebrow: "LET CURIOSITY LEAD",
    title: ["下一步，", "由它自己决定。"],
    description: "寻找地图上已知与未知的交界，选择值得探索的目标。新的行动带来新的观测，机器人开始自己走向未知。",
    capability: "从到点导航，到自主探索",
    video: "mapping-2d.mp4",
    poster: "mapping-2d-poster.jpg",
    startAt: 90,
    alt: "项目真实自主探索录屏：机器人移动并持续扩展二维地图",
    caption: "自主探索建图已实现。覆盖清扫，是接下来要完成的任务。",
    sceneLabel: "自主选择目标",
    next: "进入项目主页",
    icon: Compass,
  },
] as const;

function JourneyVideo({ source, poster, description, startAt }: {
  source: string;
  poster: string;
  description: string;
  startAt: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePlayback = () => {
      if (motion.matches) video.pause();
      else void video.play().catch(() => setPlaying(false));
    };
    updatePlayback();
    motion.addEventListener("change", updatePlayback);
    return () => {
      motion.removeEventListener("change", updatePlayback);
      video.pause();
    };
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => setPlaying(false));
    else video.pause();
  };

  return <>
    <video
      ref={videoRef}
      className="oj-video"
      src={`${mediaRoot}${source}`}
      poster={`${mediaRoot}${poster}`}
      muted
      playsInline
      loop
      preload="metadata"
      aria-label={description}
      onLoadedMetadata={event => {
        const video = event.currentTarget;
        if (Number.isFinite(video.duration) && startAt < video.duration) video.currentTime = startAt;
      }}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onError={() => { setUnavailable(true); setPlaying(false); }}
    />
    {!unavailable && <button
      className="oj-playback"
      type="button"
      onClick={togglePlayback}
      aria-label={playing ? "暂停本幕演示视频" : "播放本幕演示视频"}
      aria-pressed={playing}
    >{playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}<span>{playing ? "暂停画面" : "播放画面"}</span></button>}
    <span className="oj-recording"><VolumeX size={14} aria-hidden="true" />{unavailable ? "视频暂不可用 · 请继续浏览" : "真实项目录屏 · 静音"}</span>
  </>;
}

export default function OpeningJourney({ onComplete }: { onComplete: () => void }) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const interactedRef = useRef(false);
  const chapter = chapters[chapterIndex];
  const Icon = chapter.icon;

  const goTo = useCallback((index: number) => {
    interactedRef.current = true;
    setChapterIndex(Math.max(0, Math.min(chapters.length - 1, index)));
  }, []);

  const goNext = useCallback(() => {
    if (chapterIndex === chapters.length - 1) onComplete();
    else goTo(chapterIndex + 1);
  }, [chapterIndex, goTo, onComplete]);

  useEffect(() => {
    if (!interactedRef.current) return;
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [chapterIndex]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, video, audio, [contenteditable]:not([contenteditable='false']), [role='slider']")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onComplete();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(chapterIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chapterIndex, goNext, goTo, onComplete]);

  return <section className={`opening-journey oj-chapter-${chapter.id}`} aria-label="从模型到自主探索的项目开场">
    <div className="oj-ambient" aria-hidden="true" />
    <div className="oj-shell">
      <header className="oj-header">
        <div className="oj-brand"><ScanLine size={27} strokeWidth={1.4} aria-hidden="true" /><span>循迹<span>SWEEPLAB</span></span></div>
        <p className="oj-header-line">一个模型，如何开始自主探索</p>
        <button className="oj-skip" type="button" onClick={onComplete}>跳过开场<span className="oj-skip-key" aria-hidden="true">Esc</span></button>
      </header>

      <div className="oj-stage" key={chapter.id}>
        <div className="oj-copy">
          <p className="oj-eyebrow">{chapter.eyebrow}</p>
          <h1 className="oj-title" ref={titleRef} tabIndex={-1}>
            <span>{chapter.title[0]}</span><span>{chapter.title[1]}</span>
          </h1>
          <p className="oj-description">{chapter.description}</p>
          <p className="oj-capability"><Icon size={19} strokeWidth={1.5} aria-hidden="true" /><span>{chapter.capability}</span></p>
        </div>

        <figure className="oj-scene">
          <div className="oj-media">
            {"video" in chapter
              ? <JourneyVideo source={chapter.video} poster={chapter.poster} description={chapter.alt} startAt={chapter.startAt} />
              : <img className={`oj-image oj-image-${chapter.id}`} src={`${mediaRoot}${chapter.image}`} alt={chapter.alt} loading={chapterIndex === 0 ? "eager" : "lazy"} fetchPriority={chapterIndex === 0 ? "high" : "auto"} />}
            <div className="oj-media-shade" aria-hidden="true" />
            <span className="oj-scene-label"><Icon size={16} strokeWidth={1.5} aria-hidden="true" />{chapter.sceneLabel}</span>
            <span className="oj-frame-corner oj-frame-corner-a" aria-hidden="true" />
            <span className="oj-frame-corner oj-frame-corner-b" aria-hidden="true" />
            {chapter.id === "model" && <div className="oj-model-caption" aria-hidden="true"><span>URDF + STL</span><span>形式，成为行动的起点。</span></div>}
          </div>
          <figcaption>{chapter.caption}</figcaption>
        </figure>
      </div>

      <footer className="oj-footer">
        <nav className="oj-chapter-nav" aria-label="开场步骤">
          <ol>{chapters.map((item, index) => <li key={item.id} className={index === chapterIndex ? "is-current" : index < chapterIndex ? "is-complete" : ""}>
            <button type="button" onClick={() => goTo(index)} aria-current={index === chapterIndex ? "step" : undefined} aria-label={`查看${item.label}阶段`}><span className="oj-step-track" aria-hidden="true" /><span>{item.label}</span></button>
          </li>)}</ol>
        </nav>
        <div className="oj-actions">
          <button className="oj-back" type="button" onClick={() => goTo(chapterIndex - 1)} disabled={chapterIndex === 0}>上一步</button>
          <button className="oj-next" type="button" onClick={goNext}>{chapterIndex < chapters.length - 1 && <span>下一幕</span>}{chapter.next}</button>
        </div>
      </footer>
      <p className="oj-keyboard-note">左右方向键切换 · 随时可以跳过，也可以回看</p>
    </div>
  </section>;
}
