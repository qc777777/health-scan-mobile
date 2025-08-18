// HealthScan — Vision + Label OCR (Chinese, no voice)
// Changes requested:
// - 🗣️ Removed all voice/TTS features
// - 🇨🇳 Model now returns Chinese fields (product_name/pros/cons/summary)
// - 🧾 OCR nutrition/ingredients parsing kept; label‑based deterministic scoring preferred

function HealthScanDemo() {
  const videoRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const timerRef = React.useRef(null);

  // Controls
  const [provider, setProvider] = React.useState("openai");
  const [model, setModel] = React.useState("gpt-4o-mini");
  const [intervalMs, setIntervalMs] = React.useState(3000); // 增加到3秒，减少API调用
  const [useOCR, setUseOCR] = React.useState(true);
  const [facingMode, setFacingMode] = React.useState("environment"); // environment = 后置, user = 前置

  // Status & outputs
  const [live, setLive] = React.useState(false);
  const [status, setStatus] = React.useState("空闲");
  const [score, setScore] = React.useState(null);
  const [scoreSource, setScoreSource] = React.useState(null);
  const [productName, setProductName] = React.useState("");
  const [summary, setSummary] = React.useState("将相机对准产品或营养成分表，点击拍照分析。");
  const [pros, setPros] = React.useState([]);
  const [cons, setCons] = React.useState([]);
  const [autoScan, setAutoScan] = React.useState(false);

  // 模型配置
  const modelConfigs = {
    openai: {
      name: "OpenAI",
      flag: "🌍",
      models: [
        { id: "gpt-4o-mini", name: "GPT-4o Mini（推荐）", cost: "低" },
        { id: "gpt-4o", name: "GPT-4o（高精度）", cost: "高" }
      ]
    },
    zhipu: {
      name: "智谱AI",
      flag: "🇨🇳",
      models: [
        { id: "glm-4v-plus", name: "GLM-4V Plus（推荐）", cost: "低" },
        { id: "glm-4v", name: "GLM-4V", cost: "低" }
      ]
    },
    qwen: {
      name: "通义千问",
      flag: "🇨🇳",
      models: [
        { id: "qwen-vl-max", name: "Qwen-VL-Max（推荐）", cost: "中" },
        { id: "qwen-vl-plus", name: "Qwen-VL-Plus", cost: "低" }
      ]
    },
    baidu: {
      name: "百度文心",
      flag: "🇨🇳",
      models: [
        { id: "ernie-vision", name: "ERNIE Vision", cost: "低" }
      ]
    },
    gemini: {
      name: "Google Gemini",
      flag: "🌍",
      models: [
        { id: "gemini-1.5-pro-vision-latest", name: "Gemini 1.5 Pro Vision（推荐）", cost: "中" },
        { id: "gemini-1.5-flash-vision-latest", name: "Gemini 1.5 Flash Vision", cost: "低" }
      ]
    },
    kimi: {
      name: "Kimi（月之暗面）",
      flag: "🇨🇳",
      models: [
        { id: "moonshot-v1-8k", name: "Moonshot V1 8K（推荐）", cost: "低" }
      ]
    },
    claude: {
      name: "Claude（Anthropic）",
      flag: "🌍",
      models: [
        { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet（推荐）", cost: "高" },
        { id: "claude-3-haiku-20240307", name: "Claude 3 Haiku", cost: "低" }
      ]
    },
    doubao: {
      name: "豆包（字节跳动）",
      flag: "🇨🇳",
      models: [
        { id: "doubao-vision-pro", name: "豆包 Vision Pro（推荐）", cost: "低" }
      ]
    }
  };

  // Parsed label (if any)
  const [label, setLabel] = React.useState(null);
  const [ocrConfidence, setOcrConfidence] = React.useState(null);

  // Animation helpers
  const [animScore, setAnimScore] = React.useState(0);
  const busyRef = React.useRef(false);

  // Load/save settings
  React.useEffect(() => {
    try { 
      const p = localStorage.getItem("hs_provider");
      const m = localStorage.getItem("hs_model");
      if (p) setProvider(p);
      if (m) setModel(m);
    } catch { }
  }, []);
  React.useEffect(() => {
    try { 
      localStorage.setItem("hs_provider", provider);
      localStorage.setItem("hs_model", model);
    } catch { }
  }, [provider, model]);

  // Animate score
  React.useEffect(() => {
    if (score == null) return;
    const from = animScore;
    const to = clamp(score, 0, 10);
    const start = performance.now();
    const duration = 420;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimScore(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [score, animScore]);

  // Pause when tab hidden
  React.useEffect(() => {
    const onVis = () => {
      if (document.hidden && timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
        setStatus("已暂停（标签页不可见）");
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Camera
  async function startCamera() {
    if (videoRef.current?.srcObject) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 1920 },
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setLive(true);
      }
    } catch (e) {
      alert("相机权限或设备错误：" + (e?.message || e));
    }
  }
  function stopCamera() {
    const v = videoRef.current;
    if (v?.srcObject) {
      v.srcObject.getTracks().forEach(t => t.stop());
      v.srcObject = null;
    }
    setLive(false);
  }

  function captureFrame(maxW = 720) {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const vw = video.videoWidth || 1080;
    const vh = video.videoHeight || 1440;
    const ratio = vw / vh;
    const w = maxW;
    const h = Math.round(w / ratio);
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.8);
  }

  // —— Scoring helpers (deterministic from label) ——
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function toNumber(v) { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
  function mgNaToSaltG(na_mg) { return na_mg != null ? (na_mg * 2.5) / 1000 : undefined; }

  function computeScoreFromLabel(L) {
    const N = L.nutrition_per_100g || {};
    let sugar = toNumber(N.sugar_g);
    let sat = toNumber(N.saturated_fat_g);
    let sodium_mg = toNumber(N.sodium_mg);
    let fiber = toNumber(N.fiber_g);
    let protein = toNumber(N.protein_g);
    let salt_g = toNumber(N.salt_g);
    if (salt_g == null && sodium_mg != null) salt_g = mgNaToSaltG(sodium_mg);

    // 起始 10 分，按阈值加减
    let s = 10;
    const P = []; const C = [];

    if (sugar != null) {
      if (sugar > 22.5) { s -= 3; C.push("含糖偏高（>22.5g/100g）"); }
      else if (sugar > 5) { s -= 1.5; C.push("含糖中等（>5g/100g）"); }
      else { s += 0.5; P.push("低糖"); }
    }
    if (sat != null) {
      if (sat > 5) { s -= 3; C.push("饱和脂肪偏高（>5g/100g）"); }
      else if (sat > 1.5) { s -= 1.5; C.push("饱和脂肪中等（>1.5g/100g）"); }
      else { s += 0.5; P.push("饱和脂肪较低"); }
    }
    if (salt_g != null) {
      if (salt_g > 1.5) { s -= 3; C.push("盐分偏高（>1.5g/100g）"); }
      else if (salt_g > 0.3) { s -= 1.5; C.push("盐分中等（>0.3g/100g）"); }
      else { s += 0.5; P.push("低盐"); }
    }

    if (fiber != null) {
      if (fiber >= 6) { s += 1.0; P.push("膳食纤维高（≥6g/100g）"); }
      else if (fiber >= 3) { s += 0.5; P.push("膳食纤维来源（≥3g/100g）"); }
    }
    if (protein != null) {
      if (protein >= 20) { s += 0.7; P.push("高蛋白（≥20g/100g）"); }
      else if (protein >= 10) { s += 0.3; P.push("蛋白质来源"); }
    }

    const additives = L.additives?.length || 0;
    const ingCount = L.ingredients?.length || 0;
    if (additives >= 3 || ingCount >= 12) { s -= 1.0; C.push("配料较多/可能为超加工食品"); }

    s = clamp(Number(s.toFixed(1)), 1, 10);
    const summary = `基于标签的分数：${s}/10。` + [
      sugar != null ? ` 糖 ${sugar}g/100g` : null,
      sat != null ? ` 饱和脂肪 ${sat}g/100g` : null,
      salt_g != null ? ` 盐 ${salt_g.toFixed(2)}g/100g` : null,
      fiber != null ? ` 膳食纤维 ${fiber}g/100g` : null,
      protein != null ? ` 蛋白质 ${protein}g/100g` : null,
    ].filter(Boolean).join(" · ");

    return { score: s, pros: P, cons: C, summary };
  }

  // —— Vision call: combined assessment + OCR ——
  async function callVision(dataUrl) {
    // API Key 现在由服务器端管理

    const sys = `你是“HealthScan”——一个精简的营养助手。
必须严格返回与 JSON Schema 匹配的 JSON。
任务：(1) 给出基于画面的健康评估；(2) 若存在营养成分表/配料表，则进行 OCR 并结构化解析，尽量给出每100g数值单位。
所有自然语言字段（product_name、pros、cons、summary）一律使用中文、简洁表述。`;

    const userPrompt = `分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。`;

    const payload = {
      model,
      input: [
        { role: "system", content: sys },
        {
          role: "user", content: [
            { type: "text", text: userPrompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ]
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "HealthScanCombinedCN",
          schema: {
            type: "object", additionalProperties: false,
            properties: {
              product_name: { type: "string" },
              visual_assessment: {
                type: "object", additionalProperties: false,
                properties: {
                  score: { type: "number" },
                  pros: { type: "array", items: { type: "string" } },
                  cons: { type: "array", items: { type: "string" } },
                  summary: { type: "string" },
                },
                required: ["score", "pros", "cons", "summary"],
              },
              label: {
                type: "object", additionalProperties: true,
                properties: {
                  serving_size: { type: "string" },
                  nutrition_per_100g: {
                    type: "object", additionalProperties: true,
                    properties: {
                      energy_kcal: { type: "number" },
                      sugar_g: { type: "number" },
                      saturated_fat_g: { type: "number" },
                      sodium_mg: { type: "number" },
                      fiber_g: { type: "number" },
                      protein_g: { type: "number" },
                      salt_g: { type: "number" }
                    }
                  },
                  ingredients: { type: "array", items: { type: "string" } },
                  allergens: { type: "array", items: { type: "string" } },
                  additives: { type: "array", items: { type: "string" } },
                }
              },
              ocr_confidence: { type: "number" }
            },
            required: ["visual_assessment"]
          }
        }
      },
      temperature: 0.1,
      max_output_tokens: 550,
    };

    const res = await fetch("/ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        image: dataUrl, 
        provider: provider,
        model: model 
      }),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => String(res.status));
      throw new Error("Vision API 错误：" + txt);
    }
    const data = await res.json();
    let text = data.output_text;
    if (!text && data.output && data.output[0]?.content?.[0]?.text) text = data.output[0].content[0].text;
    if (!text) throw new Error("响应中缺少 output_text");

    let obj = null;
    try { obj = JSON.parse(text); } catch (e) { throw new Error("JSON 解析失败：" + e.message + " — " + text); }
    return obj;
  }

  // 单次拍照分析
  async function captureAndAnalyze() {
    if (!videoRef.current || busyRef.current) return;
    busyRef.current = true;
    setStatus("解析中…");
    setLive(false);
    try {
      const frame = captureFrame(760);
      const result = await callVision(frame);
      if (result) {
        const { product_name, visual_assessment, label: L, ocr_confidence } = result;
        setProductName(product_name || "");

        // Prefer deterministic label score if usable
        let usedLabel = false;
        if (useOCR && L && (L.nutrition_per_100g || L.ingredients)) {
          const det = computeScoreFromLabel(L);
          if (Number.isFinite(det.score)) {
            setScore(det.score);
            setPros(det.pros);
            setCons(det.cons);
            setSummary(det.summary);
            setScoreSource("label");
            usedLabel = true;
          }
          setLabel(L);
          setOcrConfidence(typeof ocr_confidence === 'number' ? ocr_confidence : null);
        }

        if (!usedLabel && visual_assessment) {
          const s = clamp(Number(visual_assessment.score || 0), 1, 10);
          setScore(s);
          setPros(Array.isArray(visual_assessment.pros) ? visual_assessment.pros : []);
          setCons(Array.isArray(visual_assessment.cons) ? visual_assessment.cons : []);
          setSummary(visual_assessment.summary || "");
          setScoreSource("visual");
        }
      }
      setStatus("分析完成");
      setLive(true);
    } catch (e) {
      let errorMsg = e?.message || "错误";
      
      // 特殊处理配额不足错误
      if (errorMsg.includes("quota") || errorMsg.includes("429")) {
        errorMsg = "API配额不足，请检查OpenAI账户余额或稍后重试";
      }
      
      setStatus(errorMsg);
      setLive(false);
    } finally {
      busyRef.current = false;
    }
  }

  // Scanning loop (自动扫描)
  function startScanning() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (!autoScan) return;
    
    timerRef.current = window.setInterval(captureAndAnalyze, intervalMs);
  }

  async function onStart() { 
    await startCamera(); 
    if (autoScan) startScanning(); 
    setStatus("相机已启动");
  }
  function onStop() { 
    if (timerRef.current) window.clearInterval(timerRef.current); 
    timerRef.current = null; 
    stopCamera(); 
    setStatus("已停止"); 
  }

  // UI helpers
  const ringPct = Math.round(((animScore || 0) / 10) * 100);
  const badge = animScore >= 8 ? "优秀" : animScore >= 6.5 ? "良好" : animScore >= 5 ? "一般" : animScore > 0 ? "较差" : "等待扫描";

  return (
    <div className="min-h-dvh bg-[radial-gradient(1200px_600px_at_50%_-10%,#1d2132_0%,#0e0f13_60%)] text-gray-100 grid grid-rows-[auto_1fr]">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-[#232638] bg-gradient-to-b from-white/5 to-transparent px-4 py-3 flex items-center gap-3">
        <div className="text-xs px-2 py-1 rounded-full border border-[#2b3046] bg-[#232638] text-gray-400">Demo</div>
        <h1 className="text-sm font-semibold tracking-wide">HealthScan — 视觉 + 标签OCR（中文，无语音）</h1>
        <div className="ml-auto text-xs text-gray-400">对准产品或成分表，评分与描述将实时更新。</div>
      </header>

      {/* Main */}
      <div className="grid gap-3 p-3 md:grid-cols-[minmax(360px,1fr)_1.1fr] md:h-[calc(100dvh-56px)]">
        {/* Left: camera & controls */}
        <section className="rounded-xl border border-[#24283b] bg-[#161821] p-3 grid grid-rows-[auto_1fr_auto] gap-3 min-h-[420px]">
          <div className="relative overflow-hidden rounded-lg border border-[#2a2f44] aspect-[3/4] bg-black/60">
            <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`} />
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(300px_300px_at_50%_60%,rgba(124,140,248,0.18),transparent_60%),linear-gradient(transparent_30%,rgba(45,227,162,0.08),transparent_70%)]" />
            <div className="absolute left-0 right-0 h-0.5 top-[10%] animate-[scan_2.4s_linear_infinite] shadow-[0_0_12px_rgba(45,227,162,0.7)] opacity-70 bg-[linear-gradient(90deg,transparent,rgba(45,227,162,1),transparent)]" />
          </div>

          {/* Controls */}
          <div className="grid gap-2">
            <div className="grid gap-2 md:grid-cols-3">
              <div>
                <label className="text-xs text-gray-400">AI服务商</label>
                <select value={provider} onChange={(e) => {
                  setProvider(e.target.value);
                  setModel(modelConfigs[e.target.value].models[0].id);
                }} className="w-full px-3 py-2 rounded-lg border border-[#2a2f44] bg-[#0f1118]">
                  {Object.entries(modelConfigs).map(([key, config]) => (
                    <option key={key} value={key}>
                      {config.flag} {config.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400">视觉模型</label>
                <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#2a2f44] bg-[#0f1118]">
                  {modelConfigs[provider].models.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400">扫描间隔</label>
                <select value={intervalMs} onChange={(e) => setIntervalMs(parseInt(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#2a2f44] bg-[#0f1118]">
                  <option value={3000}>3.0s（推荐）</option>
                  <option value={5000}>5.0s（省配额）</option>
                  <option value={2000}>2.0s</option>
                  <option value={1500}>1.5s</option>
                </select>
              </div>
            </div>

            <div className="grid gap-2">
              <div className="grid gap-2 md:grid-cols-2">
                <label className="inline-flex items-center gap-2 select-none">
                  <input type="checkbox" className="h-4 w-4" checked={useOCR} onChange={(e) => setUseOCR(e.target.checked)} />
                  <span>启用成分/营养标签 OCR</span>
                </label>
                <label className="inline-flex items-center gap-2 select-none">
                  <input type="checkbox" className="h-4 w-4" checked={autoScan} onChange={(e)=>{setAutoScan(e.target.checked); if(!e.target.checked && timerRef.current) {window.clearInterval(timerRef.current); timerRef.current = null;}}} />
                  <span>自动扫描（消耗配额）</span>
                </label>
              </div>
              <div className="text-[11px] text-gray-400">
                💡 API Key已在服务器端配置 | 当前：{modelConfigs[provider].flag} {modelConfigs[provider].name} - {modelConfigs[provider].models.find(m => m.id === model)?.name}
              </div>
            </div>

            <div className="grid gap-2">
              <div className="grid gap-2 md:grid-cols-2">
                <button onClick={onStart} className="px-4 py-2 rounded-xl border border-[#2b3046] bg-[linear-gradient(180deg,#1c2030,#151829)] font-semibold">📷 启动相机</button>
                <button onClick={onStop} className="px-4 py-2 rounded-xl border border-[#2b3046] bg-[linear-gradient(180deg,#1c2030,#151829)] font-semibold">⏸ 停止</button>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                <button 
                  onClick={captureAndAnalyze} 
                  disabled={!live || busyRef.current}
                  className="px-4 py-2 rounded-xl border border-[#2b3046] bg-[linear-gradient(180deg,#2de3a2,#1a9b6b)] font-semibold text-black disabled:opacity-50 disabled:bg-gray-600"
                >
                  📸 拍照分析
                </button>
                <button onClick={() => {
                  stopCamera();
                  setFacingMode(facingMode === 'environment' ? 'user' : 'environment');
                  setTimeout(startCamera, 100);
                }} className="px-4 py-2 rounded-xl border border-[#2b3046] bg-[linear-gradient(180deg,#1c2030,#151829)] font-semibold text-sm">
                  🔄 {facingMode === 'environment' ? '前置' : '后置'}
                </button>
              </div>
            </div>

            <div className="text-[11px] text-gray-400">⚠️ 演示用途：健康分数仅供参考，请以官方营养标签与个人需求为准。</div>
          </div>
        </section>

        {/* Right: live score & details */}
        <section className="relative rounded-xl border border-[#24283b] bg-[#161821] p-4 grid gap-3 grid-rows-[auto_auto_auto_1fr] min-h-[420px]">
          {/* Score header */}
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-[140px] h-[140px] rounded-full" style={{ background: `conic-gradient(#7c8cf8 ${ringPct}%, #2a2f44 0)`, boxShadow: "inset 0 0 24px rgba(0,0,0,0.4)" }}>
                <div className="absolute inset-[10px] rounded-full border border-[#262b3f] bg-[#0f1118]" />
                <div className="absolute inset-0 grid place-items-center text-4xl font-bold drop-shadow">{(animScore || 0).toFixed(1)}</div>
              </div>
              <div>
                <div className={`inline-flex items-center gap-2 text-xs rounded-full border px-3 py-1 border-[#2b3046] bg-[#10131d]`}>
                  实时分析
                  <span className={`inline-block w-2 h-2 rounded-full ${live ? "bg-[#2de3a2] shadow-[0_0_8px_#2de3a2]" : "bg-yellow-400 shadow-[0_0_8px_rgb(250,204,21)]"}`} />
                </div>
                <div className="mt-1 max-w-[38ch] truncate text-xs text-gray-300">{productName}</div>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 text-xs rounded-full border border-[#2b3046] bg-[#10131d] px-3 py-1 text-gray-300">{badge}{scoreSource ? ` · ${scoreSource === 'label' ? '来自标签' : '来自外观'}` : ''}</div>
          </div>

          {/* Animated description */}
          <div className="relative rounded-xl border border-[#2a2f44] bg-[#10131d] p-3 overflow-hidden min-h-[64px]">
            <div className="absolute -inset-[2px] pointer-events-none animate-[drift_6s_linear_infinite]" style={{ background: "radial-gradient(300px_80px_at_10%_30%,rgba(124,140,248,0.08),transparent_60%)" }} />
            <div className="relative animate-fade text-sm leading-relaxed">{summary}</div>
          </div>

          {/* Label OCR panel */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#2a2f44] bg-[#0f1118] p-3">
              <h3 className="m-0 mb-2 text-[13px] font-semibold text-gray-400 tracking-wide">营养成分（每100g）</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {label?.nutrition_per_100g ? (
                  <>
                    {label.nutrition_per_100g.energy_kcal != null && <li>能量：{label.nutrition_per_100g.energy_kcal} kcal</li>}
                    {label.nutrition_per_100g.sugar_g != null && <li>糖：{label.nutrition_per_100g.sugar_g} g</li>}
                    {label.nutrition_per_100g.saturated_fat_g != null && <li>饱和脂肪：{label.nutrition_per_100g.saturated_fat_g} g</li>}
                    {label.nutrition_per_100g.sodium_mg != null && <li>钠：{label.nutrition_per_100g.sodium_mg} mg</li>}
                    {label.nutrition_per_100g.salt_g != null && <li>盐：{label.nutrition_per_100g.salt_g} g</li>}
                    {label.nutrition_per_100g.fiber_g != null && <li>膳食纤维：{label.nutrition_per_100g.fiber_g} g</li>}
                    {label.nutrition_per_100g.protein_g != null && <li>蛋白质：{label.nutrition_per_100g.protein_g} g</li>}
                  </>
                ) : <li className="text-gray-400">尚未解析到营养表——请对准营养成分表。</li>}
                {ocrConfidence != null && <li className="text-gray-400">OCR 置信度：{(ocrConfidence * 100).toFixed(0)}%</li>}
              </ul>
            </div>
            <div className="rounded-xl border border-[#2a2f44] bg-[#0f1118] p-3">
              <h3 className="m-0 mb-2 text-[13px] font-semibold text-gray-400 tracking-wide">配料 / 过敏原</h3>
              {label?.ingredients?.length ? (
                <div className="text-sm leading-relaxed">{label.ingredients.join("， ")}</div>
              ) : (
                <div className="text-sm text-gray-400">将镜头对准配料表以识别。</div>
              )}
              {label?.allergens?.length ? (
                <div className="mt-2 text-sm"><span className="text-gray-400">过敏原：</span> {label.allergens.join("， ")}</div>
              ) : null}
            </div>
          </div>

          {/* Pros & Cons */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#2a2f44] bg-[#0f1118] p-3">
              <h3 className="m-0 mb-2 text-[13px] font-semibold text-gray-400 tracking-wide">优点</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm">{pros.map((p, i) => (<li key={i} className="animate-fade">{p}</li>))}</ul>
            </div>
            <div className="rounded-xl border border-[#2a2f44] bg-[#0f1118] p-3">
              <h3 className="m-0 mb-2 text-[13px] font-semibold text-gray-400 tracking-wide">缺点</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm">{cons.map((c, i) => (<li key={i} className="animate-fade">{c}</li>))}</ul>
            </div>
          </div>

          {/* Status */}
          <div className="absolute right-4 bottom-3 text-xs text-gray-400 inline-flex items-center gap-2">
            <span className={`inline-block w-2 h-2 rounded-full ${status.startsWith("实时") ? "bg-[#2de3a2] shadow-[0_0_8px_#2de3a2]" : status.startsWith("错误") ? "bg-rose-400" : "bg-yellow-400"}`} />
            <span>{status}</span>
          </div>
        </section>
      </div>

      {/* Hidden canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Keyframes */}
      <style>{`
        @keyframes scan { 0% { top: 10%; } 100% { top: 85%; } }
        @keyframes drift { 0% { transform: translate(0,0) } 50% { transform: translate(15%,20%) } 100% { transform: translate(0,0) } }
        @keyframes fade { from { opacity: 0; transform: translateY(4px);} to { opacity: 1; transform: none; } }
        .animate-fade { animation: fade .35s ease-out; }
      `}</style>

      {/* Footer */}
      <footer className="px-4 py-3 text-center text-xs text-gray-400">
        演示用途：使用 OpenAI Vision 进行 OCR；如有标签数据，将优先采用标签驱动的可解释评分。
      </footer>
    </div>
  );
}

// 渲染应用到页面
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(HealthScanDemo));