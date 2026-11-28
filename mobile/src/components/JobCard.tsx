import { memo } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { JobCard as Job } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { c, font } from "@/theme";
import { CompanyMark, MatchBadge, Tag, s } from "./ui";

export const JobCard = memo(function JobCard({ job }: { job: Job }) {
  return (
      <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: "/jobs/[id]", params: { id: job.id } })} accessibilityLabel={`${job.title}, ${job.company.name}`}
        style={({ pressed }) => [s.card, { gap: 12 }, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <CompanyMark company={job.company} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={font.h3} numberOfLines={2}>{job.title}</Text>
            <View style={s.row}>
              <Text style={font.small} numberOfLines={1}>{job.company.name}</Text>
              {job.company.verified && <Ionicons name="checkmark-circle" size={14} color={c.tide} accessibilityLabel="Empresa verificada" />}
              {job.company.demo && <Tag label="DEMO" />}
            </View>
          </View>
          <View style={{ alignItems: "center", gap: 6 }}>
            {job.match != null && <MatchBadge score={job.match} />}
            {job.saved && <Ionicons name="bookmark" size={18} color={c.tide} accessibilityLabel="Vaga salva" />}
          </View>
        </View>
        <View style={[s.row, { flexWrap: "wrap", columnGap: 14, rowGap: 4 }]}>
          <Meta icon="location-outline" text={job.location} />
          <Meta icon="laptop-outline" text={job.workMode} />
          <Meta icon="document-text-outline" text={job.contract} />
        </View>
        {job.salary && <Text style={{ color: c.text, fontWeight: "700", fontSize: 15 }}>{job.salary}</Text>}
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <View style={[s.row, { flexWrap: "wrap", gap: 6, flex: 1 }]}>
            {job.apprentice && <Tag label="Jovem Aprendiz" tone="gold" />}
            {job.pcd && <Tag label="PcD" tone="reef" />}
            {job.skills.slice(0, 3).map((k) => <Tag key={k} label={k} />)}
          </View>
          <Text style={[font.small, { fontSize: 12 }]}>{timeAgo(job.publishedAt)}</Text>
        </View>
      </Pressable>
  );
});

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return <View style={[s.row, { gap: 4 }]}><Ionicons name={icon} size={14} color={c.tide} /><Text style={font.small}>{text}</Text></View>;
}
