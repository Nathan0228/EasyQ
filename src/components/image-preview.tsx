import { useMemo, useState } from "react";
import { ActivityIndicator, Image, Modal, PanResponder, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppIcon } from "@/components/app-icon";
import { AppText } from "@/components/app-text";
import { useApp } from "@/context/app-context";
import { imageLoadRatio } from "@/lib/image-load-ratio";

export type PreviewImage = { url: string; description: string };

const minZoom = 1;
const maxZoom = 4;
const zoomStep = 0.5;

function clampOffset(value: number, limit: number) {
  return Math.max(-limit, Math.min(limit, value));
}

// Mounted only while open: each image starts with fresh loading/error state.
export function ImagePreview({ image, onClose }: { image: PreviewImage; onClose: () => void }) {
  const { language, monochrome } = useApp();
  const zh = language === "zh";
  const labelColor = monochrome ? "#DCDCDC" : "#DBE2DC";
  const iconColor = monochrome ? "#F5F5F5" : "#F3F5F1";
  const insets = useSafeAreaInsets();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [ratio, setRatio] = useState(1.6);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [zoom, setZoom] = useState(minZoom);
  const [offset, setOffset] = useState({ x: 0, y: 0, gestureX: 0, gestureY: 0 });
  const maxWidth = Math.max(1, Math.min(1440, viewport.width));
  const maxHeight = Math.max(1, viewport.height);
  const imageWidth = Math.min(maxWidth, maxHeight * ratio);
  const imageHeight = imageWidth / ratio;
  const maxOffsetX = Math.max(0, (imageWidth * zoom - viewport.width) / 2);
  const maxOffsetY = Math.max(0, (imageHeight * zoom - viewport.height) / 2);
  const canPan = status === "loaded" && zoom > minZoom;
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => canPan && (Math.abs(gesture.dx) > 3 || Math.abs(gesture.dy) > 3),
    onPanResponderGrant: () => {
      setOffset(current => ({ ...current, gestureX: 0, gestureY: 0 }));
    },
    onPanResponderMove: (_, gesture) => {
      const { dx, dy } = gesture;
      setOffset(current => ({
        x: clampOffset(clampOffset(current.x, maxOffsetX) + dx - current.gestureX, maxOffsetX),
        y: clampOffset(clampOffset(current.y, maxOffsetY) + dy - current.gestureY, maxOffsetY),
        gestureX: dx,
        gestureY: dy,
      }));
    },
  }), [canPan, maxOffsetX, maxOffsetY]);

  function changeZoom(next: number) {
    setZoom(Math.max(minZoom, Math.min(maxZoom, next)));
    setOffset({ x: 0, y: 0, gestureX: 0, gestureY: 0 });
  }

  const controls = [
    { icon: "zoom-out", label: zh ? "缩小图片" : "Zoom out", disabled: zoom <= minZoom, onPress: () => changeZoom(zoom - zoomStep) },
    { icon: "zoom-in", label: zh ? "放大图片" : "Zoom in", disabled: zoom >= maxZoom, onPress: () => changeZoom(zoom + zoomStep) },
    { icon: "refresh", label: zh ? "复位图片" : "Reset zoom", disabled: zoom === minZoom, onPress: () => changeZoom(minZoom) },
  ] as const;

  return <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
    <View
      accessibilityViewIsModal
      style={{ flex: 1, backgroundColor: monochrome ? "rgba(0, 0, 0, 0.94)" : "rgba(14, 18, 15, 0.94)", paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12, paddingLeft: insets.left + 16, paddingRight: insets.right + 16 }}
    >
      <Pressable accessible={false} onPress={onClose} className="absolute inset-0" />
      <View pointerEvents="box-none" className="mb-3 flex-row items-center justify-between gap-4">
        <AppText pointerEvents="none" className="text-sm" style={{ color: labelColor }}>{zh ? "图片预览" : "Image preview"}</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={zh ? "关闭图片预览" : "Close image preview"}
          onPress={onClose}
          className="image-preview-control ui-pressable h-11 w-11 items-center justify-center rounded-full border"
          style={{ backgroundColor: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.2)" }}
        >
          <AppIcon name="close" size={21} color={iconColor} />
        </Pressable>
      </View>
      <View
        {...panResponder.panHandlers}
        pointerEvents={canPan ? "auto" : "box-none"}
        className={`image-preview-stage min-h-0 flex-1 items-center justify-center overflow-hidden ${canPan ? "image-preview-stage--zoomed" : ""}`}
        onLayout={event => {
          const { width, height } = event.nativeEvent.layout;
          setViewport({ width, height });
        }}
      >
        {status !== "error" && <View style={{
          width: imageWidth,
          height: imageHeight,
          flexShrink: 0,
          transform: [
            { translateX: clampOffset(offset.x, maxOffsetX) },
            { translateY: clampOffset(offset.y, maxOffsetY) },
            { scale: zoom },
          ],
        }}>
          <Image
            accessible
            accessibilityLabel={image.description || (zh ? "文章图片" : "Article image")}
            accessibilityHint={canPan ? (zh ? "拖动查看图片细节" : "Drag to explore the image") : undefined}
            source={{ uri: image.url }}
            resizeMode="contain"
            style={{ width: "100%", height: "100%", opacity: status === "loaded" ? 1 : 0 }}
            onLoad={event => {
              const loadedRatio = imageLoadRatio(event);
              if (loadedRatio !== undefined) setRatio(loadedRatio);
              setStatus("loaded");
            }}
            onError={() => setStatus("error")}
          />
          {status === "loading" && <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
            <ActivityIndicator color={labelColor} accessibilityLabel={zh ? "正在加载图片" : "Loading image"} />
          </View>}
        </View>}
        {status === "error" && <AppText accessibilityLiveRegion="polite" className="px-5 text-center text-sm leading-6" style={{ color: labelColor }}>{zh ? "图片加载失败，请关闭后重试。" : "The image could not be loaded. Close and try again."}</AppText>}
      </View>
      <View className="mt-3 flex-row items-center justify-center gap-2">
        <AppText accessibilityLiveRegion="polite" className="mr-1 w-14 text-center text-sm" style={{ color: labelColor, fontVariant: ["tabular-nums"] }}>{Math.round(zoom * 100)}%</AppText>
        {controls.map(control => {
          const disabled = status !== "loaded" || control.disabled;
          return <Pressable
            key={control.icon}
            accessibilityRole="button"
            accessibilityLabel={control.label}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={control.onPress}
            className="image-preview-control ui-pressable h-11 w-11 items-center justify-center rounded-full border"
            style={{ backgroundColor: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.2)", opacity: disabled ? 0.35 : 1 }}
          >
            <AppIcon name={control.icon} size={21} color={iconColor} />
          </Pressable>;
        })}
      </View>
      <View pointerEvents="none" className="mt-3 h-12 justify-center">
        {Boolean(image.description) && <AppText numberOfLines={2} className="text-center text-sm leading-6" style={{ color: labelColor }}>{image.description}</AppText>}
      </View>
    </View>
  </Modal>;
}
