import { useFocusEffect, usePreventRemove } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Modal, Switch, View } from "react-native";
import { AdminLogin } from "@/components/admin-login";
import { AppText } from "@/components/app-text";
import { Eyebrow, Loading, Notice, PortalScreen, TextLink } from "@/components/portal-ui";
import { ToolIcon } from "@/components/tool-card";
import { AppButton, AppInput, Card, SectionLabel } from "@/components/ui";
import { useApp } from "@/context/app-context";
import { useBlogSession } from "@/context/blog-session";
import { ApiError, blogAPI } from "@/lib/blog-api";
import { internalTools, type InternalTool } from "@/lib/internal-tools";
import type { ExternalTool, ToolInput } from "@/types/tool";

const empty: ToolInput = { name: "", description: "", url: "", iconUrl: "", version: 0 };
type Editor = { id?: string; initial: ToolInput; form: ToolInput };
type ToolField = "name" | "description" | "url" | "iconUrl";
const internalIDs = Object.keys(internalTools) as InternalTool[];

function toolForm({ name, description, url, iconUrl, version }: ExternalTool): ToolInput {
  return { name, description, url, iconUrl, version };
}

function VisibilitySwitch({ name, hidden, disabled, onChange }: {
  name: string;
  hidden: boolean;
  disabled: boolean;
  onChange: (hidden: boolean) => void;
}) {
  const { colors, monochrome } = useApp();
  return <View className="min-h-12 flex-row items-center gap-3">
    <AppText className="text-sm" style={{ color: colors.secondary }}>{hidden ? "已隐藏" : "公开显示"}</AppText>
    <Switch accessibilityLabel={`公开显示 ${name}`} value={!hidden} disabled={disabled} onValueChange={value => onChange(!value)}
      trackColor={monochrome ? { false: colors.secondary, true: colors.accent } : undefined}
      thumbColor={monochrome ? colors.surface : undefined}
      ios_backgroundColor={monochrome ? colors.secondary : undefined} />
  </View>;
}

export default function ToolManager() {
  const { colors, monochrome } = useApp();
  const { token, setToken } = useBlogSession();
  const [tools, setTools] = useState<ExternalTool[]>([]);
  const [hiddenInternal, setHiddenInternal] = useState<string[]>([]);
  const [visibilitySupported, setVisibilitySupported] = useState<boolean>();
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<ExternalTool | null>(null);
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const loadID = useRef(0);
  const dirty = editor !== null && JSON.stringify(editor.form) !== JSON.stringify(editor.initial);
  usePreventRemove(dirty || busy, ({ repeat }) => { if (!busy) setLeave(() => repeat); });
  const load = useCallback(async (refresh = false) => {
    if (!token) return;
    const id = ++loadID.current;
    setLoading(true); setError("");
    try {
      const result = await blogAPI.adminTools(token).catch(async e => {
        if (!(e instanceof ApiError) || (e.status !== 404 && e.status !== 405)) throw e;
        return { ...(await blogAPI.tools(refresh)), legacy: true };
      });
      if (id !== loadID.current) return;
      setTools(result.tools);
      setHiddenInternal(result.hiddenInternalTools);
      setVisibilitySupported(!("legacy" in result));
    } catch (e) {
      if (id !== loadID.current) return;
      if (e instanceof ApiError && e.status === 401) setToken(null);
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      if (id === loadID.current) setLoading(false);
    }
  }, [token, setToken]);
  useFocusEffect(useCallback(() => {
    void load();
    return () => { loadID.current++; };
  }, [load]));
  function handleError(e: unknown) {
    if (e instanceof ApiError && e.status === 401) setToken(null);
    setError(e instanceof Error ? e.message : "操作失败，请重试");
  }
  function edit(tool?: ExternalTool) {
    const form = tool ? toolForm(tool) : { ...empty };
    setEditor({ id: tool?.id, initial: form, form }); setError(""); setMessage("");
  }
  function update(field: ToolField, value: string) {
    setEditor(current => current ? { ...current, form: { ...current.form, [field]: value } } : null);
  }
  async function save() {
    if (!token || !editor || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const saved = await blogAPI.saveTool(token, editor.form, editor.id);
      setTools(current => editor.id ? current.map(tool => tool.id === saved.id ? saved : tool) : [...current, saved]);
      setEditor(null); setMessage("入口已保存。");
    } catch (e) { handleError(e); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!token || !deleting || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await blogAPI.deleteTool(token, deleting);
      setTools(current => current.filter(tool => tool.id !== deleting.id));
      setDeleting(null); setMessage("入口已删除。");
    } catch (e) { handleError(e); setDeleting(null); }
    finally { setBusy(false); }
  }

  async function changeVisibility(tool: InternalTool | ExternalTool, hidden: boolean) {
    if (!token || busy || loading || !visibilitySupported) return;
    setBusy(true); setError(""); setMessage("");
    try {
      let name: string;
      if (typeof tool === "string") {
        await blogAPI.setInternalToolHidden(token, tool, hidden);
        setHiddenInternal(current => hidden ? [...new Set([...current, tool])] : current.filter(id => id !== tool));
        name = internalTools[tool].zh.name;
      } else {
        const saved = await blogAPI.saveTool(token, { ...toolForm(tool), hidden }, tool.id);
        setTools(current => current.map(item => item.id === saved.id ? saved : item));
        name = saved.name;
      }
      setMessage(`${name}已${hidden ? "隐藏" : "恢复显示"}。`);
    } catch (e) { handleError(e); }
    finally { setBusy(false); }
  }

  if (!token) return <AdminLogin />;
  const controlsDisabled = busy || loading || editor !== null || deleting !== null;
  return <PortalScreen>
    <TextLink href="/admin" label="← 管理首页" />
    <Eyebrow>TOOL DIRECTORY</Eyebrow>
    <AppText accessibilityRole="header" className="mb-4 text-[32px] font-semibold">管理工具入口</AppText>
    <AppText className="mb-6 text-sm leading-6" style={{ color: colors.secondary }}>设置工具是否出现在首页和公开工具箱。隐藏后，可以随时在此恢复显示。</AppText>
    {Boolean(error) && <Notice message={error} />}
    {Boolean(message) && <Notice message={message} />}
    <View className="mb-3 flex-row flex-wrap items-center justify-between gap-3">
      <AppText accessibilityRole="header" className="text-lg font-semibold">站内工具</AppText>
      <AppButton compact iconName="refresh" label="重新加载" variant="secondary" disabled={controlsDisabled} onPress={() => void load(true)} />
    </View>
    {loading && <Loading />}
    {visibilitySupported === false && <Notice message="升级 EasyQ API 后即可管理工具的公开显示。" />}
    {visibilitySupported && <View className="mb-7">
      {internalIDs.map(id => <View key={id} className="flex-row flex-wrap items-center justify-between gap-x-3 border-b py-2" style={{ borderColor: colors.border }}>
        <AppText className="text-base font-semibold">{internalTools[id].zh.name}</AppText>
        <VisibilitySwitch name={internalTools[id].zh.name} hidden={hiddenInternal.includes(id)} disabled={controlsDisabled} onChange={hidden => void changeVisibility(id, hidden)} />
      </View>)}
    </View>}
    <AppText accessibilityRole="header" className="mb-3 mt-3 text-lg font-semibold">站外工具</AppText>
    {editor ? <Card>
      <AppText accessibilityRole="header" className="mb-5 text-xl font-semibold">{editor.id ? "编辑网站" : "添加网站"}</AppText>
      <View className="gap-4">
        <View><SectionLabel>网站名称</SectionLabel><AppInput accessibilityLabel="网站名称" value={editor.form.name} editable={!busy} onChangeText={v => update("name", v)} maxLength={80} placeholder="给网站一个好记的名字" /></View>
        <View><SectionLabel>网址 · HTTP / HTTPS</SectionLabel><AppInput accessibilityLabel="网站网址" value={editor.form.url} editable={!busy} onChangeText={v => update("url", v)} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={2048} placeholder="https://example.com" /></View>
        <View><SectionLabel>图标地址 · 公开 HTTPS 图片，可留空</SectionLabel><AppInput accessibilityLabel="图标地址" value={editor.form.iconUrl} editable={!busy} onChangeText={v => update("iconUrl", v)} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={2048} placeholder="https://example.com/icon.png" /></View>
        <View><SectionLabel>介绍</SectionLabel><AppInput accessibilityLabel="网站介绍" value={editor.form.description} editable={!busy} onChangeText={v => update("description", v)} multiline maxLength={400} placeholder="它能帮你做什么？" /></View>
        <View className="gap-3 sm:flex-row"><View className="flex-1"><AppButton iconName="save" label={busy ? "保存中…" : "保存入口"} disabled={busy} onPress={() => void save()} /></View><AppButton iconName="close" label="取消编辑" variant="secondary" disabled={busy} onPress={() => dirty ? setLeave(() => () => setEditor(null)) : setEditor(null)} /></View>
      </View>
    </Card> : <AppButton iconName="plus" label="添加站外网站" onPress={() => edit()} disabled={controlsDisabled} />}
    {!loading && !error && tools.length === 0 && <Notice message="还没有站外网站，可以从一个常用的网站开始。" />}
    {tools.map(tool => <View key={tool.id} className="gap-4 border-b py-6" style={{ borderColor: colors.border }}>
      <View className="flex-row items-center gap-4"><ToolIcon key={tool.iconUrl || "default"} uri={tool.iconUrl} name={tool.name} /><View className="flex-1"><AppText className="text-lg font-semibold">{tool.name}</AppText><AppText numberOfLines={2} className="mt-1 text-xs" style={{ color: colors.secondary }}>{tool.url}</AppText></View></View>
      <AppText className="text-sm leading-6" style={{ color: colors.secondary }}>{tool.description}</AppText>
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <View className="flex-row flex-wrap gap-2"><AppButton compact iconName="edit" label="编辑" variant="secondary" disabled={controlsDisabled} onPress={() => edit(tool)} /><AppButton compact iconName="trash" label="删除" variant="danger" disabled={controlsDisabled} onPress={() => setDeleting(tool)} /></View>
        {visibilitySupported && <VisibilitySwitch name={tool.name} hidden={tool.hidden === true} disabled={controlsDisabled} onChange={hidden => void changeVisibility(tool, hidden)} />}
      </View>
    </View>)}
    <TextLink href="/tools" label="查看公开工具页 →" />
    <Modal transparent visible={deleting !== null || leave !== null} animationType="fade" onRequestClose={() => { if (!busy) { setDeleting(null); setLeave(null); } }}>
      <View className="flex-1 items-center justify-center p-6" style={{ backgroundColor: monochrome ? "rgba(0,0,0,0.58)" : "rgba(16,24,18,0.58)" }}><View className="w-full max-w-[430px] gap-4 rounded-3xl p-6" style={{ backgroundColor: colors.surface }}>
        <AppText accessibilityRole="header" className="text-xl font-semibold">{deleting ? "删除这个入口？" : "放弃未保存的修改？"}</AppText>
        <AppText className="text-sm leading-6">{deleting ? `“${deleting.name}”将从工具页移除，原网站不受影响。` : "离开后本次编辑内容将不会保存。"}</AppText>
        <AppButton iconName="close" label="取消" variant="secondary" disabled={busy} onPress={() => { setDeleting(null); setLeave(null); }} />
        <AppButton iconName={deleting ? "trash" : "close"} label={busy ? "处理中…" : deleting ? "确认删除" : "放弃修改"} variant="danger" disabled={busy} onPress={() => { if (deleting) void remove(); else { const next = leave; setLeave(null); setEditor(null); next?.(); } }} />
      </View></View>
    </Modal>
  </PortalScreen>;
}
