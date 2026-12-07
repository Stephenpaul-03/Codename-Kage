import React from "react";
import { View, useWindowDimensions } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ActivityIndicator, Button, Checkbox, Chip, HelperText, IconButton, ProgressBar, RadioButton, Switch, TextInput, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { ActionRow } from "@/components/ActionRow";
import { ContentCard } from "@/components/ContentCard";
import { DesignText as Text } from "@/components/DesignText";
import { EmptyState } from "@/components/EmptyStates";
import { SectionLabel } from "@/components/SectionLabel";
import { SheetCard } from "@/components/SheetCard";
import { SlidingPillToggle } from "@/components/SlidingPillToggle";
import { TabletCardGrid } from "@/components/TabletCardGrid";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { AlertModal } from "@/components/alert/AlertModal";
import { PermissionRequestModal } from "@/components/alert/PermissionRequestModal";
import { FlowDisclosure } from "@/components/animations/FlowDisclosure";
import { useMotionEnabled } from "@/components/animations/Motion";
import { InlineDatePicker } from "@/components/datepicker/DatePickerModal";
import { Page } from "@/components/layout/Page";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SettingsSheetHandle } from "@/components/modal/SheetHandle";
import { BottomTabBar } from "@/components/tabbar/BottomTabBar";
import { ExpressiveTabBar } from "@/components/tabbar/ExpressiveTabBar";
import { ExpressiveRailDestination } from "@/components/tabbar/TabletRailDestinations";
import { toast } from "@/components/toast/ToastProvider";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import type { RootParamList } from "@/navigation/types";
import { appPages } from "@/src/config/app";
import { DataListExample, LoadingAndRecoveryExample, PickerAndMenuExample, UndoSnackbarExample } from "./StarterComponentExamples";

type Overlay = "modal" | "sheet" | "alert" | "slide" | "permission" | "date" | null;
const panelExamples = [
  { presentation: "modal", title: "Center modal", description: "A generic dialog with caller-provided content and actions." },
  { presentation: "sheet", title: "Bottom sheet", description: "A generic sheet with a handle. Adapts to a centered dialog on tablets." },
] as const;
const examples = [
  "Typography", "Button", "Input", "Checkbox", "Radio button", "Switch", "Sliding toggle", "Chip",
  "Search", "Searchable picker", "Overflow menu", "Date picker", "Center modal", "Bottom sheet", "Alert",
  "List and table", "Empty state", "Progress", "Loading skeleton", "Offline banner", "Inline error", "Toast", "Undo snackbar",
  "Cards and action rows", "Disclosure", "Bottom bar", "Navigation rail",
];
const classicRoutes = appPages.map(page => ({
  key: page.key,
  name: page.key,
  title: page.title,
  icon: (props: { color: string; size: number }) => <Icon name={page.icon} {...props} />,
}));

function Example({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  const theme = useTheme();
  return <ContentCard>
    <SectionLabel label={title} />
    <Text style={{ color: theme.colors.onSurfaceVariant }}>{description}</Text>
    {children}
  </ContentCard>;
}

function DemoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 14 }}>
      <Text variant="headlineSmall" accessibilityRole="header">{title}</Text>
      {children}
    </View>
  );
}
const wrap = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 } as const;

export function ComponentDemoScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const insets = useSafeAreaInsets();
  const tablet = useTabletLayout();
  const { width } = useWindowDimensions();
  const columns = tablet && width >= 800;
  const [overlay, setOverlay] = React.useState<Overlay>(null);
  const [query, setQuery] = React.useState("");
  const [input, setInput] = React.useState("");
  const [checked, setChecked] = React.useState(false);
  const [enabled, setEnabled] = React.useState(true);
  const [radio, setRadio] = React.useState("first");
  const [chip, setChip] = React.useState(true);
  const [selection, setSelection] = React.useState<"list" | "grid">("list");
  const [expanded, setExpanded] = React.useState(false);
  const [date, setDate] = React.useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [calendarMonth, setCalendarMonth] = React.useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = React.useState(new Date().getFullYear());
  const dismiss = () => setOverlay(null);
  const filtered = examples.filter(item => item.toLowerCase().includes(query.trim().toLowerCase()));

  return <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <View style={{ paddingTop: insets.top + 12, paddingLeft: insets.left + 16, paddingRight: insets.right + 20, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <IconButton icon="arrow-left" accessibilityLabel="Go back" onPress={() => navigation.goBack()} />
      <Text variant="titleLarge" style={{ flex: 1, fontWeight: "800" }}>Components</Text>
      <IconButton icon="cog-outline" accessibilityLabel="Open settings" onPress={() => navigation.popTo("Settings")} />
    </View>
    <Page bottomSpace={false}>
      <DemoSection title="Basics">
        <TabletCardGrid columns={columns}>
          <Example title="Typography" description="Shared heading, title, body, and label styles.">
            <Text variant="headlineMedium">A rounded headline</Text>
            <Text variant="titleLarge">A section title</Text>
            <Text variant="bodyMedium">Body text for longer content.</Text>
            <Text variant="labelLarge">A control label</Text>
          </Example>
          <Example title="Button" description="Primary, secondary, text, icon, loading, and disabled states.">
            <View style={wrap}>
              <Button mode="contained" onPress={() => toast.success("Primary button pressed")}>Primary</Button>
              <Button mode="outlined" onPress={() => toast.info("Secondary button pressed")}>Secondary</Button>
              <Button mode="text" onPress={() => toast.info("Text button pressed")}>Text</Button>
              <IconButton icon="heart-outline" accessibilityLabel="Favorite example" onPress={() => toast.info("Favorite pressed")} />
              <Button mode="contained" loading onPress={() => toast.info("Loading button preview")}>Loading</Button>
              <Button mode="contained" disabled>Disabled</Button>
            </View>
          </Example>
          <Example title="Input" description="Editable text, supporting text, validation, and a disabled field.">
            <TextInput label="Your name" mode="outlined" value={input} onChangeText={setInput} />
            <HelperText type="info">{input ? `Hello, ${input}.` : "Type to try the input."}</HelperText>
            <TextInput label="Validation example" mode="outlined" value="" error editable={false} />
            <HelperText type="error">This field is required.</HelperText>
            <TextInput label="Disabled input" mode="outlined" value="Read only" disabled />
          </Example>
          <Example title="Checkbox" description="Independent selection, indeterminate, and disabled states.">
            <Checkbox.Item label="Select this option" status={checked ? "checked" : "unchecked"} onPress={() => setChecked(value => !value)} />
            <Checkbox.Item label="Partially selected" status="indeterminate" onPress={() => toast.info("Indeterminate state preview")} />
            <Checkbox.Item label="Disabled option" status="unchecked" disabled />
            <Text accessibilityLiveRegion="polite">{checked ? "Selected" : "Not selected"}</Text>
          </Example>
          <Example title="Radio button" description="Choose exactly one option in a group.">
            <RadioButton.Group value={radio} onValueChange={setRadio}>
              <RadioButton.Item label="First option" value="first" />
              <RadioButton.Item label="Second option" value="second" />
              <RadioButton.Item label="Disabled option" value="disabled" disabled />
            </RadioButton.Group>
            <Text accessibilityLiveRegion="polite">Selected: {radio}</Text>
          </Example>
          <Example title="Switch" description="An on/off control with a disabled example.">
            <View style={[wrap, { justifyContent: "space-between" }]}><Text>Enable example</Text><Switch accessibilityLabel="Enable example" value={enabled} onValueChange={setEnabled} /></View>
            <View style={[wrap, { justifyContent: "space-between" }]}><Text>Disabled switch</Text><Switch accessibilityLabel="Disabled switch" value={false} disabled /></View>
            <Text accessibilityLiveRegion="polite">{enabled ? "On" : "Off"}</Text>
          </Example>
          <Example title="Sliding toggle" description="Tap an option or drag the pill between choices.">
            <SlidingPillToggle value={selection} onChange={setSelection} options={[
              { key: "list", label: "List", icon: "format-list-bulleted", color: theme.colors.primary },
              { key: "grid", label: "Grid", icon: "view-grid-outline", color: theme.colors.primary },
            ]} />
            <Text accessibilityLiveRegion="polite">Selected view: {selection}</Text>
          </Example>
          <Example title="Chip" description="Selectable, action, and disabled chips.">
            <View style={wrap}>
              <Chip selected={chip} onPress={() => setChip(value => !value)}>Selectable</Chip>
              <Chip icon="plus" onPress={() => toast.info("Chip action pressed")}>Action</Chip>
              <Chip disabled>Disabled</Chip>
            </View>
          </Example>
        </TabletCardGrid>
      </DemoSection>
      <DemoSection title="Pickers & overlays">
        <TabletCardGrid columns={columns}>
          <Example title="Search" description="Type to filter the sample component names.">
            <UniversalSearchBar value={query} onChangeText={setQuery} bg={theme.colors.surfaceVariant} placeholder="Search component names" />
            <Text accessibilityLiveRegion="polite">{filtered.length ? filtered.join(" · ") : "No matching components"}</Text>
          </Example>
          <Example title="Searchable picker & menu" description="Filter choices in a sheet or dialog, or use the menu for quick actions.">
            <PickerAndMenuExample />
          </Example>
          <Example title="Date picker" description="Calendar selection using the shared date picker.">
            <Text accessibilityLiveRegion="polite">Selected date: {date}</Text>
            <Button icon="calendar-outline" mode="outlined" onPress={() => {
              const [year, month] = date.split("-").map(Number);
              setCalendarYear(year); setCalendarMonth(month - 1); setOverlay("date");
            }}>Choose date</Button>
          </Example>
          {panelExamples.map(({ presentation, title, description }) => (
            <Example key={presentation} title={title} description={description}>
              <Button mode="outlined" onPress={() => setOverlay(presentation)}>Open {title.toLowerCase()}</Button>
            </Example>
          ))}
          <Example title="Alert" description="Confirmation, slide-to-confirm, and permission prompt examples.">
            <Button mode="outlined" onPress={() => setOverlay("alert")}>Confirmation alert</Button>
            <Button mode="outlined" onPress={() => setOverlay("slide")}>Slide confirmation</Button>
            <Button mode="outlined" onPress={() => setOverlay("permission")}>Permission prompt</Button>
          </Example>
        </TabletCardGrid>
      </DemoSection>
      <DemoSection title="Data & feedback">
        <Example title="List & table" description="Sort and select collections in a list on phones or a table on wider screens.">
          <DataListExample />
        </Example>
        <TabletCardGrid columns={columns}>
          <Example title="Empty state" description="A placeholder with an icon, explanation, and optional action.">
            <EmptyState icon="folder-open-outline" title="Nothing here yet" subtitle="New items will appear here." hint="Create an example" onHintPress={() => toast.success("Empty-state action pressed")} />
          </Example>
          <Example title="Progress & loading" description="A spinner and a progress bar showing 60 percent.">
            <ActivityIndicator accessibilityLabel="Loading example" />
            <ProgressBar progress={0.6} accessibilityLabel="Example progress" accessibilityValue={{ min: 0, max: 100, now: 60 }} />
            <Text>60% complete</Text>
          </Example>
          <Example title="Loading & recovery" description="Preview a loading skeleton, an offline banner, and an inline error with Retry.">
            <LoadingAndRecoveryExample />
          </Example>
          <Example title="Toast" description="Transient success, information, and error feedback.">
            <View style={wrap}>
              <Button mode="outlined" onPress={() => toast.success("Saved successfully")}>Success</Button>
              <Button mode="outlined" onPress={() => toast.info("A little information")}>Info</Button>
              <Button mode="outlined" onPress={() => toast.error("An example error message")}>Error</Button>
            </View>
          </Example>
          <Example title="Undo snackbar" description="Choose Top or Bottom, then archive and restore a sample collection.">
            <UndoSnackbarExample />
          </Example>
        </TabletCardGrid>
      </DemoSection>
      <DemoSection title="Layout & navigation">
        <TabletCardGrid columns={columns}>
          <Example title="Cards & action rows" description="ContentCard frames each example. SheetCard groups reusable ActionRows.">
            <SheetCard theme={theme} style={{ marginHorizontal: 0, marginBottom: 0 }}>
              <ActionRow label="Sample action" description="Tap to see feedback" icon="cursor-default-click-outline" theme={theme} onPress={() => toast.info("Action row pressed")} />
              <ActionRow label="Appearance settings" description="Preview another display mode or accent" icon="palette-outline" theme={theme} onPress={() => navigation.popTo("Settings")} />
            </SheetCard>
          </Example>
          <Example title="Disclosure" description="Expand and collapse content in place.">
            <Button accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)} icon={expanded ? "chevron-up" : "chevron-down"}>Toggle disclosure</Button>
            <FlowDisclosure open={expanded}>
              <View style={{ paddingVertical: 12 }}><Text>More detail appears here and moves the content below.</Text></View>
            </FlowDisclosure>
          </Example>
          <Example title="Bottom bar" description="Try selecting a page in the Classic and Expressive bottom bars.">
            <DemoNavigation variant="classic" />
            <DemoNavigation variant="expressive" />
          </Example>
          <Example title="Navigation rail" description="The same destinations used on wide screens, with local selection."><DemoRail /></Example>
        </TabletCardGrid>
      </DemoSection>
    </Page>
    {panelExamples.map(({ presentation, title }) => (
      <AnimatedPaperModal key={presentation} visible={overlay === presentation} onDismiss={dismiss} presentation={presentation} scrollable
        contentContainerStyle={{ backgroundColor: theme.colors.surface, borderRadius: 28, width: "100%", maxWidth: 520, alignSelf: "center" }}>
        {presentation === "sheet" ? <SettingsSheetHandle /> : null}
        <View style={{ padding: 24, gap: 18 }}>
          <Text variant="headlineSmall">{title}</Text>
          <Text>Place any content here: text, inputs, a list, or your own layout.</Text>
          <View style={wrap}><Button onPress={dismiss}>Cancel</Button><Button mode="contained" onPress={() => { dismiss(); toast.success("Example confirmed"); }}>Confirm</Button></View>
        </View>
      </AnimatedPaperModal>
    ))}
    <AlertModal isOpen={overlay === "alert" || overlay === "slide"} title={overlay === "slide" ? "Slide to confirm" : "Confirm example"}
      message="This action shows demo feedback." confirmLabel="Confirm" cancelLabel="Cancel" confirmMode={overlay === "slide" ? "slide" : "button"}
      onCancel={dismiss} onConfirm={() => { dismiss(); toast.success("Example confirmed"); }} />
    <PermissionRequestModal isOpen={overlay === "permission"} title="Permission prompt" message="Preview this prompt without requesting a device permission."
      primaryLabel="Simulate allow" secondaryLabel="Not now" onSecondary={dismiss} onPrimary={() => { dismiss(); toast.info("Permission accepted (demo)"); }} />
    <InlineDatePicker showSummaryCard visible={overlay === "date"} onDismiss={dismiss} date={date} onDateChange={setDate} isMobileLayout={!tablet} width={width} bottom={insets.bottom}
      calendarMonth={calendarMonth} calendarYear={calendarYear} onMonthChange={setCalendarMonth} onYearChange={setCalendarYear} />
  </View>;
}

function DemoNavigation({ variant }: { variant: "classic" | "expressive" }) {
  const theme = useTheme();
  const motion = useMotionEnabled();
  const [index, setIndex] = React.useState(0);
  const position = useSharedValue(0);
  const driving = useSharedValue(false);
  const target = useSharedValue(-1);
  const select = (next: number) => {
    setIndex(next);
    target.value = next;
    driving.value = true;
    position.value = withTiming(next, { duration: motion ? 180 : 0 }, () => { driving.value = false; });
  };
  return <View style={{ gap: 12 }}>
    <SectionLabel label={variant === "classic" ? "Classic" : "Expressive"} />
    {variant === "classic" ? (
      <BottomTabBar inline routes={classicRoutes} activeIndex={index} onTabPress={select} driver={{ position, driving, target }} />
    ) : <View style={{ padding: 6, borderRadius: 36, backgroundColor: theme.colors.surfaceVariant }}>
      <ExpressiveTabBar routes={appPages} position={position} driving={driving} navigationTarget={target} activeTab={appPages[index].key} reduceMotion={!motion}
        onSettle={setIndex} onSelect={key => select(appPages.findIndex(page => page.key === key))} />
    </View>}
    <Text accessibilityLiveRegion="polite">Selected page: {appPages[index].title}</Text>
  </View>;
}

function DemoRail() {
  const [selected, setSelected] = React.useState<string>(appPages[0].key);
  return <View style={{ gap: 12 }}>
    <View style={{ width: 100, alignSelf: "center", gap: 8 }}>
      {appPages.map(page => <ExpressiveRailDestination key={page.key} label={page.title} icon={page.icon} selected={selected === page.key} onPress={() => setSelected(page.key)} />)}
    </View>
    <Text accessibilityLiveRegion="polite">Selected page: {appPages.find(page => page.key === selected)?.title}</Text>
  </View>;
}
