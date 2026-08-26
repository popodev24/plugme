import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#1a1a1a" },
  name: { fontSize: 22, fontWeight: 700, marginBottom: 2 },
  contact: { fontSize: 9, color: "#555", marginBottom: 16 },
  sectionTitle: {
    fontSize: 11, fontWeight: 700, textTransform: "uppercase",
    letterSpacing: 1, marginTop: 14, marginBottom: 6,
    borderBottom: "1pt solid #ccc", paddingBottom: 3,
  },
  summary: { lineHeight: 1.4 },
  entryHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  entryTitle: { fontWeight: 700 },
  entryDates: { color: "#666" },
  entryDescription: { lineHeight: 1.35, marginBottom: 2 },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1, lineHeight: 1.35 },
  skillsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  skillPill: {
    fontSize: 9, backgroundColor: "#f0f0f0", borderRadius: 3,
    paddingVertical: 3, paddingHorizontal: 7, marginRight: 4, marginBottom: 4,
  },
});

type ExperienceEntry = {
  title: string;
  company: string;
  startDate?: string;
  endDate?: string;
  description: string;
  highlights?: string[];
};

type EducationEntry = {
  degree: string;
  institution: string;
  year?: string;
};

export type StructuredCv = {
  fullName: string;
  email?: string;
  summary: string;
  skills: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  certifications?: string[];
};

function dateRange(start?: string, end?: string) {
  if (!start && !end) return "";
  return `${start ?? ""} - ${end ?? "Present"}`;
}

export function RevampedCvPdf({ cv }: { cv: StructuredCv }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{cv.fullName}</Text>
        {cv.email ? <Text style={styles.contact}>{cv.email}</Text> : null}

        <Text style={styles.sectionTitle}>Summary</Text>
        <Text style={styles.summary}>{cv.summary}</Text>

        <Text style={styles.sectionTitle}>Experience</Text>
        {cv.experience.map((job, i) => (
          <View key={i} style={{ marginBottom: 8 }}>
            <View style={styles.entryHeader}>
              <Text style={styles.entryTitle}>{job.title} — {job.company}</Text>
              <Text style={styles.entryDates}>{dateRange(job.startDate, job.endDate)}</Text>
            </View>
            {job.description ? (
              <Text style={styles.entryDescription}>{job.description}</Text>
            ) : null}
            {(job.highlights ?? []).map((h, j) => (
              <View key={j} style={styles.bullet}>
                <Text style={styles.bulletDot}>•</Text>
                <Text style={styles.bulletText}>{h}</Text>
              </View>
            ))}
          </View>
        ))}

        <Text style={styles.sectionTitle}>Education</Text>
        {cv.education.map((ed, i) => (
          <View key={i} style={styles.entryHeader}>
            <Text style={styles.entryTitle}>{ed.degree} — {ed.institution}</Text>
            <Text style={styles.entryDates}>{ed.year ?? ""}</Text>
          </View>
        ))}

        {cv.certifications && cv.certifications.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Certifications</Text>
            <Text style={styles.summary}>{cv.certifications.join(", ")}</Text>
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Skills</Text>
        <View style={styles.skillsRow}>
          {cv.skills.map((s, i) => (
            <Text key={i} style={styles.skillPill}>{s}</Text>
          ))}
        </View>
      </Page>
    </Document>
  );
}
