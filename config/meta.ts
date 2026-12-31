import { MetaConfig } from '@/types'

export const siteUrl = 'https://h4u.app'
export const siteName = 'handoutsforyou'

export const defaultMetaConfig: MetaConfig = {
    title: 'HandoutsForYou (h4u) | BITS Pilani Student Resources',
    description:
        'Find BITS Hyderabad course handouts, previous year questions, grading and reviews. Explore BITS Pilani placements, summer internships and Practice School cutoffs.',
}

export const publicPages: Record<string, MetaConfig> = {
    '/': defaultMetaConfig,
    '/ps': {
        title: 'BITS Pilani Practice School | PS1 and PS2',
        description:
            'Plan Practice School preferences with PS1 and PS2 CGPA cutoffs, station reviews, stipends and student chronicles from BITS Pilani.',
    },
    '/chambers': {
        title: 'BITS Hyderabad Professor Chambers',
        description:
            'Search the BITS Pilani Hyderabad Campus faculty directory by professor name to find chamber numbers.',
    },
    '/bitsofa': {
        title: 'BITS of Advice | Student Guides for BITS Pilani',
        description:
            'Read student-written guides to first-year academics, electives, projects and campus life at BITS Pilani.',
    },
    '/minors': {
        title: 'BITS Pilani Minor Programmes',
        description:
            'Compare minor programmes at BITS Pilani, including core courses, elective pools, minimum units and Hyderabad campus availability.',
    },

    '/zob/ctcs': {
        title: 'BITS Pilani Placements and Company-wise CTCs',
        description:
            'Compare student-reported placement packages by company, campus and year. See base pay, joining and relocation bonuses, variable pay and benefits.',
    },
    '/zob/sicompanies': {
        title: 'BITS Pilani Summer Internships (SI)',
        description:
            'Look up summer internship companies, roles, eligibility, CGPA cutoffs and stipends reported by BITS students across recruitment years.',
    },
    '/zob/resources': {
        title: 'BITS Pilani Placement and SI Chronicles',
        description:
            'Explore placement and summer internship interview experiences by campus, plus preparation resources shared by BITS students.',
    },
    '/ps/cutoffs/ps1': {
        title: 'BITS Pilani PS1 CGPA Cutoffs',
        description:
            'Explore student-reported Practice School I allotments by batch, station, CGPA range and round to plan your PS1 preferences.',
    },
    '/ps/cutoffs/ps2': {
        title: 'BITS Pilani PS2 CGPA Cutoffs and Stipends',
        description:
            'Compare Practice School II stations by semester, CGPA, allotment round, stipend and offshoot scores reported by BITS students.',
    },
    '/ps/reviews/ps1': {
        title: 'BITS Pilani PS1 Station Reviews',
        description:
            'Search Practice School I station reviews by name and compare what BITS students experienced across PS1 batches.',
    },
    '/ps/reviews/ps2': {
        title: 'BITS Pilani PS2 Station Reviews',
        description:
            'Read student reviews of Practice School II stations and compare PS2 project experiences before ranking your preferences.',
    },
    '/ps/chronicles': {
        title: 'BITS Pilani Practice School Chronicles',
        description:
            'Browse PS1 and PS2 chronicles from BITS Pilani students to learn about station assignments, projects and day-to-day work.',
    },
    '/courses/handouts': {
        title: 'BITS Hyderabad Course Handouts',
        description:
            'Search BITS Pilani Hyderabad Campus handouts by course code or title and compare syllabi, evaluation components and reading lists by semester.',
    },
    '/courses/pyqs': {
        title: 'BITS Hyderabad Previous Year Questions (PYQs)',
        description:
            'Find past exam papers by course and semester at BITS Pilani Hyderabad Campus. Use previous midsem and comprehensive exam questions for revision.',
    },
    '/courses/prereqs': {
        title: 'BITS Pilani Course Prerequisites',
        description:
            'Search by course name or code to check prerequisites, corequisites and alternative paths before registering for BITS courses.',
    },
    '/courses/prereqs/cascade': {
        title: 'BITS Pilani Prerequisite Cascade',
        description:
            'Trace which BITS courses depend on a pending course and see how a missed prerequisite can affect later semesters.',
    },
    '/courses/grading': {
        title: 'BITS Hyderabad Course Grading and Averages',
        description:
            'Look up grade boundaries, marks and class averages by course, professor and semester at BITS Pilani Hyderabad Campus.',
    },
    '/courses/reviews': {
        title: 'BITS Hyderabad Course and Professor Reviews',
        description:
            'Search student reviews by course or professor to compare workload, teaching and assessments at BITS Pilani Hyderabad Campus.',
    },
    '/courses/resources': {
        title: 'BITS Hyderabad Course Notes and Study Resources',
        description:
            'Find student-shared notes, lecture slides and study guides by course at BITS Pilani Hyderabad Campus.',
    },
    '/higherstudies/resources': {
        title: 'Higher Studies after BITS Pilani',
        description:
            'Browse resources from BITS students and alumni on applying for master’s programmes and MBAs after graduation.',
    },
}

// Older page keys and private pages are not additional sitemap entries.
const otherPages: Record<string, MetaConfig> = {
    si: publicPages['/zob/sicompanies'],
    higherstudies: publicPages['/higherstudies/resources'],
    confessions: {
        title: 'Confessions.',
        description:
            'Share your thoughts anonymously. A safe space for the BITS community to express themselves.',
    },
    testimonials: {
        title: 'Add Testimonial.',
        description:
            'Submit a yearbook testimonial through h4u. Split long messages to fit yearbook limits.',
    },
}

export function getMetaConfig(key: string): MetaConfig {
    return publicPages['/' + key] ?? otherPages[key] ?? defaultMetaConfig
}
