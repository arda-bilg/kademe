import type {
  FytRecord,
  Gender,
  MockExam,
  MsuSchool,
  PuanTuru,
  SmartAlert,
  SubjectScores,
  UserProfile,
} from '../types';

export function calcNet(dogru: number, yanlis: number): number {
  const safeD = Math.max(0, dogru);
  const safeY = Math.max(0, yanlis);
  return Math.round((safeD - safeY / 4) * 100) / 100;
}

export function calcExamNets(scores: SubjectScores) {
  const turkce = calcNet(scores.turkce.dogru, scores.turkce.yanlis);
  const matematik = calcNet(scores.matematik.dogru, scores.matematik.yanlis);
  const sosyal = calcNet(scores.sosyal.dogru, scores.sosyal.yanlis);
  const fen = calcNet(scores.fen.dogru, scores.fen.yanlis);
  const toplam = Math.round((turkce + matematik + sosyal + fen) * 100) / 100;
  return { turkce, matematik, sosyal, fen, toplam };
}

/**
 * ÖSYM MSÜ katsayılarına uyumlu simülasyon puan hesaplayıcısı.
 * Her puan türü için 0 net = ~100 taban, 120 tam net = 500.00 puan ölçeği kullanılır.
 */
export function calcMsuScoresFromNets(nets: {
  turkce: number;
  matematik: number;
  sosyal: number;
  fen: number;
}): Record<PuanTuru, number> {
  const clampScore = (v: number) =>
    Math.round(Math.min(500, Math.max(100, v)) * 100) / 100;

  const t = Math.max(-10, Math.min(40, nets.turkce));
  const m = Math.max(-10, Math.min(40, nets.matematik));
  const s = Math.max(-5, Math.min(20, nets.sosyal));
  const f = Math.max(-5, Math.min(20, nets.fen));

  return {
    SAY: clampScore(100 + t * 2.45 + m * 4.45 + s * 1.1 + f * 5.1),
    EA: clampScore(100 + t * 3.95 + m * 4.25 + s * 2.6 + f * 1.0),
    SOZ: clampScore(100 + t * 4.8 + m * 1.5 + s * 6.4 + f * 1.0),
    GN: clampScore(100 + t * 3.45 + m * 3.45 + s * 3.1 + f * 3.1),
  };
}

export function calcExamMsuScores(scores: SubjectScores): Record<PuanTuru, number> {
  return calcMsuScoresFromNets(calcExamNets(scores));
}

export function getSchoolCutoff(school: MsuSchool, gender: Gender): number {
  if (gender === 'Kadin' && school.tabanKadin !== null) {
    return school.tabanKadin;
  }
  return school.tabanErkek;
}

export interface FytBreakdown {
  mekikScore: number; // out of 30
  sinavScore: number; // out of 30
  kosuScore: number; // out of 40
  totalScore: number; // out of 100
  zeroBranches: string[];
  eliminated: boolean;
}

export function calcFytScore(
  record: Pick<FytRecord, 'mekik' | 'sinav' | 'kosuSeconds'>,
  gender: Gender
): FytBreakdown {
  const zeroBranches: string[] = [];

  let mekikScore = 0;
  let sinavScore = 0;
  let kosuScore = 0;

  if (gender === 'Erkek') {
    if (record.mekik < 20) {
      zeroBranches.push('Mekik (<20 tekrar)');
    } else {
      mekikScore = Math.min(30, Math.round(1 + ((record.mekik - 20) / 36) * 29));
    }

    if (record.sinav < 12) {
      zeroBranches.push('Şınav (<12 tekrar)');
    } else {
      sinavScore = Math.min(30, Math.round(1 + ((record.sinav - 12) / 36) * 29));
    }

    if (record.kosuSeconds >= 85 || record.kosuSeconds <= 0) {
      zeroBranches.push('400m Koşu (≥01:25)');
    } else {
      kosuScore = Math.min(40, Math.round(2 + ((84 - record.kosuSeconds) / 26) * 38));
    }
  } else {
    if (record.mekik < 15) {
      zeroBranches.push('Mekik (<15 tekrar)');
    } else {
      mekikScore = Math.min(30, Math.round(1 + ((record.mekik - 15) / 33) * 29));
    }

    if (record.sinav < 4) {
      zeroBranches.push('Şınav (<4 tekrar)');
    } else {
      sinavScore = Math.min(30, Math.round(1 + ((record.sinav - 4) / 30) * 29));
    }

    if (record.kosuSeconds >= 105 || record.kosuSeconds <= 0) {
      zeroBranches.push('400m Koşu (≥01:45)');
    } else {
      kosuScore = Math.min(40, Math.round(2 + ((104 - record.kosuSeconds) / 32) * 38));
    }
  }

  return {
    mekikScore,
    sinavScore,
    kosuScore,
    totalScore: mekikScore + sinavScore + kosuScore,
    zeroBranches,
    eliminated: zeroBranches.length >= 2,
  };
}

export function formatSecondsAsPace(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getSortedExams(exams: MockExam[]): MockExam[] {
  return [...exams].sort((a, b) => a.date.localeCompare(b.date));
}

export function generateSmartAlerts(
  user: UserProfile,
  schools: MsuSchool[]
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const sorted = getSortedExams(user.exams);
  const targetSchool =
    schools.find((s) => s.id === user.targetSchoolId) ?? schools[0];

  if (sorted.length === 0) {
    alerts.push({
      id: 'no-exams',
      severity: 'info',
      title: 'Henüz kayıtlı MSÜ denemen yok',
      description:
        'İlk deneme sonucunu girerek tahmini MSÜ puanlarını, hedef okul mesafeni ve ders bazlı trend analizini başlatabilirsin.',
      actionLabel: 'İlk Denemeni Ekle',
      targetTab: 'exams',
    });
  }

  if (sorted.length >= 2) {
    const prev = calcExamNets(sorted[sorted.length - 2].scores);
    const curr = calcExamNets(sorted[sorted.length - 1].scores);

    const subjectChecks: Array<{
      key: keyof typeof curr;
      label: string;
    }> = [
      { key: 'turkce', label: 'Türkçe' },
      { key: 'matematik', label: 'Temel Matematik' },
      { key: 'sosyal', label: 'Sosyal Bilimler' },
      { key: 'fen', label: 'Fen Bilimleri' },
    ];

    for (const s of subjectChecks) {
      const diff = Math.round((curr[s.key] - prev[s.key]) * 100) / 100;
      if (diff <= -1.75) {
        alerts.push({
          id: `drop-${s.key}`,
          severity: 'danger',
          title: `${s.label} netlerinde sert düşüş (${diff} net)`,
          description: `Son deneme (${sorted[sorted.length - 1].title}) verisinde ${s.label} neti ${prev[s.key]}'den ${curr[s.key]}'e geriledi. Yanlış analizini kontrol edip telafi etütü planlaman önerilir.`,
          actionLabel: 'Denemeyi İncele',
          targetTab: 'exams',
        });
      }
    }

    if (sorted.length >= 3) {
      const prev2 = calcExamNets(sorted[sorted.length - 3].scores);
      if (curr.toplam > prev.toplam && prev.toplam > prev2.toplam) {
        const gain = Math.round((curr.toplam - prev2.toplam) * 100) / 100;
        alerts.push({
          id: 'streak-up',
          severity: 'success',
          title: `Son 3 denemede kesintisiz yükseliş (+${gain} net)`,
          description: `Toplam netin istikrarlı biçimde ${prev2.toplam}'den ${curr.toplam}'e çıktı. Çalışma tempon hedefte ilerliyor.`,
          actionLabel: 'Grafiği Gör',
          targetTab: 'exams',
        });
      }
    }
  }

  // Target school gap check
  if (sorted.length >= 1 && targetSchool) {
    const latest = sorted[sorted.length - 1];
    const latestScores = calcExamMsuScores(latest.scores);
    const relevantScore = latestScores[targetSchool.puanTuru];
    const cutoff = getSchoolCutoff(targetSchool, user.gender);
    const gap = Math.round((relevantScore - cutoff) * 100) / 100;

    if (gap >= 0) {
      alerts.push({
        id: 'target-pass',
        severity: 'success',
        title: `${targetSchool.shortName} (${targetSchool.puanTuru}) çağrı barajı geçildi (+${gap} puan)`,
        description: `Güncel tahmini puanın (${relevantScore.toFixed(2)}), ${user.gender === 'Erkek' ? 'Erkek' : 'Kadın'} aday referans tabanı olan ${cutoff.toFixed(2)} puanın üzerinde. Güvenli payı korumaya odaklan.`,
        actionLabel:
          user.examTrack === 'kpss-ortaogretim'
            ? 'Hedef Kadrolar'
            : 'Hedef Okullar',
        targetTab: 'targets',
      });
    } else if (gap >= -18) {
      alerts.push({
        id: 'target-close',
        severity: 'warning',
        title: `${targetSchool.shortName} hedefine ${Math.abs(gap).toFixed(2)} puan kaldı`,
        description: `Mevcut ${relevantScore.toFixed(2)} puan ile ${cutoff.toFixed(2)} tabanına çok yakınsın. Alan ağırlıklı +4 ila +5 net artışı barajı açacaktır.`,
        actionLabel: 'Puan Simülatörü',
        targetTab: 'targets',
      });
    } else {
      alerts.push({
        id: 'target-far',
        severity: 'danger',
        title: `${targetSchool.shortName} tabanına ${Math.abs(gap).toFixed(2)} puan fark`,
        description: `Hedef okul (${cutoff.toFixed(2)} puan) için haftalık etüt ve konu tamamlama temponu artırman gerekiyor.`,
        actionLabel: 'Haftalık Program',
        targetTab: 'schedule',
      });
    }
  }

  // Recurring mistake tags
  const tagCounts: Record<string, number> = {};
  for (const exam of sorted.slice(-3)) {
    for (const tag of exam.weakTopics) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }
  const recurring = Object.entries(tagCounts).filter(([, count]) => count >= 2);
  if (recurring.length > 0) {
    alerts.push({
      id: 'recurring-topics',
      severity: 'warning',
      title: `Tekrarlayan hata konuları: ${recurring.map(([t]) => t).join(', ')}`,
      description: `Son 3 denemenin en az 2'sinde aynı konularda hata kaydı var. Konu takip ekranından tekrar durumuna alıp soru çözümü planla.`,
      actionLabel: 'Konu Takibine Git',
      targetTab: 'topics',
    });
  }

  // FYT check
  if (user.fytRecords.length > 0) {
    const latestFyt = user.fytRecords[user.fytRecords.length - 1];
    const fytEval = calcFytScore(latestFyt, user.gender);
    if (fytEval.eliminated) {
      alerts.push({
        id: 'fyt-elim',
        severity: 'danger',
        title: 'FYT Elenme Riski: 2+ branşta 0 puan sınırı',
        description: `Son fiziksel testte ${fytEval.zeroBranches.join(' ve ')} baraj altında kaldı. MSB kılavuzuna göre 2 branştan 0 puan elenme sebebidir.`,
        actionLabel: 'FYT Planına Git',
        targetTab: 'fyt',
      });
    } else if (fytEval.zeroBranches.length === 1) {
      alerts.push({
        id: 'fyt-warn',
        severity: 'info',
        title: `FYT Tek Branş Uyarısı: ${fytEval.zeroBranches[0]}`,
        description: `Toplam FYT puanın ${fytEval.totalScore}/100 ancak 1 branş baraj altında. Risk almamak için zayıf branşa odaklan.`,
        actionLabel: 'FYT Hesaplayıcı',
        targetTab: 'fyt',
      });
    }
  }

  return alerts;
}
