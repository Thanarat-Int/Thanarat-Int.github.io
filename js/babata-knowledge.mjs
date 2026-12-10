const thai = /[\u0E00-\u0E7F]/;
const comparisonAnswerLimit = 3;

function normalize(text) {
    return text.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\bc\+\+/g, ' cplusplus ')
        .replace(/\bc#/g, ' csharp ')
        .replace(/[^a-z0-9\u0E00-\u0E7F]+/g, ' ')
        .trim();
}

function aliasMatcher(alias) {
    const text = normalize(alias);
    const pattern = thai.test(text) ? null : new RegExp(`(?:^|[^a-z0-9])${text}(?=$|[^a-z0-9])`);
    const weight = Math.min(text.replaceAll(' ', '').length, 35) + 4 * text.split(' ').length;
    return question => {
        if (text.length === 1 && question !== text && !question.includes('language ' + text) && !question.includes('ภาษา ' + text)) return 0;
        if (!(pattern ? pattern.test(question) : question.includes(text))) return 0;
        return weight + (text === question ? 15 : 0);
    };
}

function readRecords(markdown) {
    const records = markdown.split(/^## /m).slice(1).map(entry => {
        const [head, english, thaiText] = entry.trim().split(/^### (?:English|ไทย)\s*$/m);
        const [heading, aliasLine] = head.trim().split(/\r?\n/);
        const [id, parent, sourceText] = heading.split(' | ');
        if (!id || !parent || !sourceText || !aliasLine?.startsWith('Aliases: ') || !english?.trim() || !thaiText?.trim()) {
            throw new Error(`Invalid portfolio knowledge entry: ${id || heading}`);
        }
        return {
            id,
            parent: parent === '-' ? null : parent,
            sources: sourceText === '-' ? [] : sourceText.split(', '),
            aliases: aliasLine.slice('Aliases: '.length).split(' | '),
            en: english.trim(),
            th: thaiText.trim()
        };
    });
    if (!records.length) throw new Error('Portfolio knowledge has no entries');
    return records;
}

function certificateRecords(certificates) {
    const lines = certificates.map(({ title, issuer }) => `• ${title} — ${issuer}`).join('\n');
    return [{
        id: 'certificates',
        parent: 'profile',
        sources: ['certificates'],
        aliases: ['certificate', 'certificates', 'certifications', 'credentials', 'certified', 'ใบเซอร์', 'ใบรับรอง', 'ประกาศนียบัตร', 'ใบประกาศ'],
        en: `The portfolio displays ${certificates.length} certificates:\n${lines}`,
        th: `Portfolio แสดงใบรับรอง ${certificates.length} รายการค่ะ\n${lines}`
    }, ...certificates.map(({ title, issuer }, index) => ({
        id: `certificate-${index}`,
        parent: 'certificates',
        sources: ['certificates'],
        aliases: [title],
        en: `Thanarat’s portfolio lists “${title}” from ${issuer}.`,
        th: `ใน Portfolio มีใบรับรอง “${title}” จาก ${issuer} ค่ะ`
    }))];
}

function portfolioSkillRecords(skills) {
    return skills.map(({ name, category }, index) => ({
        id: 'portfolio-skill-' + index,
        parent: 'skills',
        sources: ['skills'],
        aliases: name === 'Make' ? ['Make.com'] : [name],
        rankAdjustment: -3,
        en: 'The portfolio lists ' + name + ' under ' + category + '.',
        th: 'ใน Portfolio คุณกอล์ฟระบุ ' + name + ' ไว้ในหมวด ' + category + ' ค่ะ'
    }));
}

function profileRecords(profile) {
    if (!profile) return [];
    const records = [];
    if (profile.fullName && profile.nickname) {
        records.push({
            id: 'name',
            parent: 'profile',
            sources: ['home'],
            aliases: ['real name', 'full name', 'nickname', 'what is his name', 'ชื่อจริง', 'ชื่อเต็ม', 'ชื่อเล่น', 'ชื่ออะไร'],
            en: `His full name is Thanarat Chuephasuk (${profile.fullName}), and his nickname is Golf (${profile.nickname}).`,
            th: `ชื่อจริงคือ ${profile.fullName} (Thanarat Chuephasuk) ชื่อเล่น ${profile.nickname} ค่ะ`
        });
    }
    const birthday = profile.birthDate?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (birthday) {
        const [, year, month, day] = birthday;
        const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
        const dateParts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts();
        const today = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
        const isBeforeBirthday = today.month + today.day < month + day;
        const age = Number(today.year) - Number(year) - Number(isBeforeBirthday);
        records.push({
            id: 'birthday',
            parent: 'profile',
            sources: [],
            aliases: ['birthday', 'birth date', 'how old is thanarat', 'how old is golf', 'how old is he', 'how old are you', 'age', 'อายุ', 'วันเกิด', 'เกิดวันไหน', 'เกิดวันที่'],
            en: `Thanarat was born on ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}. He is ${age} years old.`,
            th: `คุณกอล์ฟเกิดวันที่ ${date.toLocaleDateString('th-TH-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} ตอนนี้อายุ ${age} ปีค่ะ`
        });
    }
    return records;
}

function fallback(language) {
    return language === 'th'
        ? 'ดิฉันยังไม่มีข้อมูลที่ยืนยันคำตอบนี้จากเรซูเม่หรือ Portfolio ค่ะ'
        : 'I don’t have enough information in Thanarat’s résumé or portfolio to verify that.';
}

const shortFollowUp = /^(?:and |then |what about |how about |what tools|tell me more|more details|expand|แล้ว|ต่อเลย|เล่าเพิ่ม|บอกเพิ่ม|ขอรายละเอียด|ใช้เครื่องมือ|ทำอะไร|รายละเอียดเพิ่ม)/;
const ambiguousFacts = /\b(?:kubernetes|salary|compensation|pay rate|home address|password|ceo|stock price|headcount|how many (?:users|clients|employees|dashboards)|how much (?:money|revenue))\b|เงินเดือน|รายได้ส่วนตัว|ที่อยู่บ้าน|รหัสผ่าน|ราคาหุ้น|จำนวนพนักงาน|ผู้บริหารสูงสุด|กี่แดชบอร์ด|กี่คน/;
const greetings = /^(?:hi|hello|hey|สวัสดี|หวัดดี)(?:\s|$)/;
const thanks = /^(?:thanks|thank you|ขอบคุณ)(?:\s|$)/;
const companyTopics = new Set(['byd', 'sirivatana', 'cj']);
const broadTopics = new Set(['profile', 'experience', 'skills', 'projects', 'education', 'certificates', 'assistant']);

export function createPortfolioKnowledge(markdown, { profile, certificates = [], skills = [] } = {}) {
    const records = [
        ...readRecords(markdown),
        ...profileRecords(profile),
        ...portfolioSkillRecords(skills),
        ...(certificates.length ? certificateRecords(certificates) : [])
    ];
    const byId = new Map(records.map(record => [record.id, record]));
    let context = null;

    for (const record of records) {
        record.matches = record.aliases.map(aliasMatcher);
        record.ancestors = [];
        for (let parent = record.parent; parent; parent = byId.get(parent)?.parent) {
            if (!byId.has(parent) || record.ancestors.includes(parent)) {
                throw new Error(`Invalid knowledge parent for ${record.id}: ${parent}`);
            }
            record.ancestors.push(parent);
        }
    }

    function bydTopic(input) {
        if (/we ?com|reporting|รายงาน/.test(input)) return byId.get('byd-reporting');
        if (/power ?bi|dashboard|analytics|แดชบอร์ด|วิเคราะห์ข้อมูล/.test(input)) return byId.get('byd-analytics');
        if (/agent|ai adoption|เอเจนต์/.test(input)) return byId.get('byd-agents');
        return byId.get('byd');
    }

    function contextualMatch(input, candidates) {
        if (!context || !shortFollowUp.test(input)) return null;
        if (candidates.some(record => companyTopics.has(record.id) || record.ancestors.includes('experience'))) return null;
        if (context.id === 'byd' || context.ancestors.includes('byd')) {
            const topic = bydTopic(input);
            return topic.id === 'byd' ? context : topic;
        }
        if (companyTopics.has(context.id) || !candidates.length || candidates.every(record => broadTopics.has(record.id))) {
            return context;
        }
        return null;
    }

    function answerCertificateQuery(input, language) {
        const issuerMatches = certificates.filter(({ issuer }) => {
            const issuerAliases = issuer === 'Amazon Web Services' ? [issuer, 'AWS'] : [issuer];
            return issuerAliases.some(name => aliasMatcher(name)(input));
        });
        if (!issuerMatches.length) return null;
        const list = issuerMatches.map(({ title, issuer }) => `• ${title} — ${issuer}`).join('\n');
        return language === 'th'
            ? `พบใบรับรองที่เกี่ยวข้องใน Portfolio ค่ะ\n${list}`
            : `The portfolio lists these certificates from that issuer:\n${list}`;
    }

    return {
        answer(rawQuestion) {
            const language = thai.test(rawQuestion) ? 'th' : 'en';
            const input = normalize(rawQuestion);
            if (!input || ambiguousFacts.test(input)) return { text: fallback(language), sources: [] };

            const hits = records.map(record => ({
                record,
                score: Math.max(...record.matches.map(match => match(input))) + (record.rankAdjustment ?? 0)
            })).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score);
            const specific = hits.filter(({ record }) => {
                return !hits.some(hit => hit.record.ancestors.includes(record.id));
            }).map(hit => hit.record);
            const informative = specific.filter(record => record.id !== 'assistant');
            let candidates = informative.length ? informative : specific;

            const compare = /\b(?:compare|versus|vs)\b|เทียบ|เปรียบเทียบ/.test(input)
                || candidates.filter(record => companyTopics.has(record.id)).length > 1;
            const company = candidates.find(record => companyTopics.has(record.id));
            const dated = candidates.find(record => record.id === 'employment-dates');
            const prior = candidates.find(record => record.id === 'prior-byd');
            const followUp = contextualMatch(input, candidates);

            if (dated || prior || followUp) {
                candidates = [dated ?? prior ?? followUp];
            } else if (company && !compare) {
                const companyTopic = candidates.find(record => record.ancestors.includes(company.id));
                candidates = [companyTopic ?? (company.id === 'byd' ? bydTopic(input) : company)];
            }
            if (!candidates.length && greetings.test(input)) candidates = [byId.get('assistant')];
            if (!candidates.length && thanks.test(input)) {
                return { text: language === 'th' ? 'ยินดีค่ะ' : 'You’re welcome.', sources: [] };
            }
            if (!candidates.length) return { text: fallback(language), sources: [] };

            const selected = candidates.slice(0, compare ? comparisonAnswerLimit : 1);
            context = selected[0];
            const certificateAnswer = context.id === 'certificates' ? answerCertificateQuery(input, language) : null;
            return {
                text: certificateAnswer ?? selected.map(record => record[language]).join('\n\n'),
                sources: [...new Set(selected.flatMap(record => record.sources))].slice(0, 4)
            };
        }
    };
}
