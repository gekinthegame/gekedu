#!/usr/bin/env python3
"""Generate staged K & G1 PE reference standards JSON, SOURCES.json, and ACTIVITY_LOG_SCHEMA.json (Freeze 3).

All 83/83 benchmarks (40 K + 43 G1) were live-verified via CPALMS PreviewStandard/PrintStandard/<id>
on 2026-12-27 (including the 14 K IDs recovered by @chad #4009 from Course #22697 / 5015020).

Per PLAN.md Step 3 & Step 8 and MARKETING_PLAN.md, PE is guidance + parent activity log only:
zero taught lessons, zero PE games, zero computer-graded quizzes, zero mastery checks.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))

STRANDS = {
    'M': 'Movement Competency',
    'C': 'Cognitive Abilities',
    'L': 'Lifetime Fitness',
    'R': 'Responsible Behaviors and Values',
}

# (code, text, cpalms_id, clarifications)
K_ROWS = [
    # Movement Competency (13) — ALL live-verified via PrintStandard (Course 22697 / 5015020)
    ('PE.K.M.1.1', 'Use a variety of locomotor skills to travel in personal and general space.', 7624, []),
    ('PE.K.M.1.2', 'Strike objects using body parts forcefully.', 7628, []),
    ('PE.K.M.1.3', 'Balance a lightweight object on a paddle/racket while moving.', 7630, []),
    ('PE.K.M.1.4', 'Strike an object forcefully using a modified, long-handled implement of various sizes, weights and compositions.', 7634, []),
    ('PE.K.M.1.5', 'Use two hands to bounce and catch a large playground ball.', 7636, []),
    ('PE.K.M.1.6', 'Participate in a variety of introductory water skills.', 7638, []),
    ('PE.K.M.1.7', 'Catch a variety of self-tossed objects.', 7641, []),
    ('PE.K.M.1.8', 'Roll and throw a variety of objects using an underhand motion.', 7644, []),
    ('PE.K.M.1.9', 'Throw a variety of objects forcefully using an overhand motion.', 7647, []),
    ('PE.K.M.1.10', 'Perform a creative-movement sequence with a clear beginning balance, at least one movement and a clear ending shape.', 7649, []),
    ('PE.K.M.1.11', 'Balance on a variety of body parts.', 7650, []),
    ('PE.K.M.1.12', 'Perform a variety of rolling actions.', 7657, []),
    ('PE.K.M.1.13', 'Move in a variety of ways in relation to others.', 7659, []),
    # Cognitive Abilities (8) — ALL live-verified
    ('PE.K.C.2.1', 'Recognize locomotor skills.', 7897, []),
    ('PE.K.C.2.2', 'Recognize physical activities have safety rules and procedures.', 7925, []),
    ('PE.K.C.2.3', 'Recognize technology can be utilized during physical activity.', 7926, []),
    ('PE.K.C.2.4', 'Recognize there are deep and shallow areas of a pool, and identify the dangers of entering a body of water without supervision.', 7927, []),
    ('PE.K.C.2.5', 'Recognize the concept of a dominant hand/foot for throwing/striking/kicking patterns.', 7928, []),
    ('PE.K.C.2.6', 'Recite cues for a variety of movement patterns and skills.', 7929, []),
    ('PE.K.C.2.7', 'Identify personal and general space.', 7930, []),
    ('PE.K.C.2.8', 'Recognize movement concepts.', 7931, []),
    # Lifetime Fitness (13) — ALL live-verified
    ('PE.K.L.3.1', 'Identify a moderate physical activity.', 8041, []),
    ('PE.K.L.3.2', 'Identify a vigorous physical activity.', 8042, []),
    ('PE.K.L.3.3', 'Identify opportunities for involvement in physical activities during the school day.', 8043, []),
    ('PE.K.L.3.4', 'Identify opportunities for involvement in physical activities after the school day.', 8044, []),
    ('PE.K.L.3.5', 'Describe physical-activity goal-setting.', 8045, []),
    ('PE.K.L.3.6', 'Identify the benefits of participating in physical activity.', 8046, []),
    ('PE.K.L.3.7', 'Verbally state the search used before crossing a roadway.', 8047, []),
    ('PE.K.L.4.1', 'Identify the location of muscles that help the body perform specific physical activities.', 8084, []),
    ('PE.K.L.4.2', 'Identify that the heart beats faster during more intense physical activity.', 8085, []),
    ('PE.K.L.4.3', 'Identify activities that increase breathing and heart rate.', 8086, []),
    ('PE.K.L.4.4', 'Identify a physiological sign of participating in physical activity.', 8087, []),
    ('PE.K.L.4.5', 'Identify a benefit of flexibility.', 8088, []),
    ('PE.K.L.4.6', 'Differentiate between healthy and unhealthy food choices.', 8089, []),
    # Responsible Behaviors and Values (6) — ALL live-verified
    ('PE.K.R.5.1', 'Identify ways to cooperate with a partner during physical activity.', 8134, []),
    ('PE.K.R.5.2', 'Use equipment safely and properly.', 8135, []),
    ('PE.K.R.5.3', 'Identify ways to treat others with respect during physical activity.', 8136, []),
    ('PE.K.R.6.1', 'Identify physical activities that are enjoyable.', 8153, []),
    ('PE.K.R.6.2', 'Identify a benefit of willingly trying new movements and motor skills.', 8154, []),
    ('PE.K.R.6.3', 'Identify the benefits of continuing to participate when not successful on the first try.', 8155, []),
]

G1_ROWS = [
    # Movement Competency (14) — ALL live-verified (Course 22698 / 5015030)
    ('PE.1.M.1.1', 'Travel using various locomotor skills while changing directions, pathways and speeds.', 7757, []),
    ('PE.1.M.1.2', 'Strike an object upward using body parts.', 7758, []),
    ('PE.1.M.1.3', 'Strike a lightweight object upward continuously using a paddle/racket.', 7759, []),
    ('PE.1.M.1.4', 'Strike a stationary object a short distance using a modified, long-handled implement so that the object travels in the intended direction.', 7760, []),
    ('PE.1.M.1.5', 'Dribble an object with hands or feet while demonstrating control in general space.', 7763, []),
    ('PE.1.M.1.6', 'Demonstrate a variety of basic water skills.', 7765, []),
    ('PE.1.M.1.7', 'Move in different directions to catch a variety of self-tossed objects.', 7766, []),
    ('PE.1.M.1.8', 'Demonstrate an underhand-throwing motion for accuracy using correct technique.', 7770, []),
    ('PE.1.M.1.9', 'Demonstrate an overhand-throwing motion for distance using correct technique.', 7772, []),
    ('PE.1.M.1.10', 'Perform a self-designed creative movement/dance sequence with a clear beginning balance, use of one movement and a different and clear ending shape.', 7774, []),
    ('PE.1.M.1.11', 'Demonstrate a sequence of a balance, a roll and a different balance.', 7775, []),
    ('PE.1.M.1.12', 'Demonstrate the ability to take weight onto hands.', 7777, []),
    ('PE.1.M.1.13', 'Chase, flee and dodge to avoid or catch others.', 7780, []),
    ('PE.1.M.1.14', 'Use a variety of takeoff and landing patterns to jump, hop and leap safely in relation to various types of equipment.', 7782, []),
    # Cognitive Abilities (9)
    ('PE.1.C.2.1', 'Identify the critical elements of locomotor skills.', 7932, []),
    ('PE.1.C.2.2', 'Identify safety rules and procedures for teacher-selected physical activities.', 7933, []),
    ('PE.1.C.2.3', 'Identify technology that can be utilized to enhance physical activity.', 7934, []),
    ('PE.1.C.2.4', 'Identify the rules for safe water activities, and recognize the importance of having a lifeguard near water or in a swimming facility.', 7935, []),
    ('PE.1.C.2.5', 'Recognize the importance of practicing to improve performance.', 7936, []),
    ('PE.1.C.2.6', 'Use skill cues to improve performance.', 7937, []),
    ('PE.1.C.2.7', 'Identify dominant hand/foot for use with throwing/dribbling/striking/kicking skills.', 7938, []),
    ('PE.1.C.2.8', 'Identify movement concepts.', 7939, []),
    ('PE.1.C.2.9', 'Name examples of warm-up and cool-down exercises.', 7940, []),
    # Lifetime Fitness (14)
    ('PE.1.L.3.1', 'Identify a moderate physical activity.', 8048, []),
    ('PE.1.L.3.2', 'Identify a vigorous physical activity.', 8049, []),
    ('PE.1.L.3.3', 'Identify opportunities for involvement in physical activities during the school day.', 8050, []),
    ('PE.1.L.3.4', 'Identify opportunities for involvement in physical activities after the school day.', 8051, []),
    ('PE.1.L.3.5', 'Set physical-activity goals.', 8052, []),
    ('PE.1.L.3.6', 'Identify the health benefits of physical activity.', 8053, []),
    ('PE.1.L.3.7', 'Identify edges, pedestrians, vehicles and traffic.', 8054, []),
    ('PE.1.L.4.1', 'Identify a benefit of strengthening muscles.', 8090, []),
    ('PE.1.L.4.2', 'Identify the components of health-related physical fitness.', 8091, []),
    ('PE.1.L.4.3', 'Identify the changes in heart rate before, during and after physical activity.', 8092, []),
    ('PE.1.L.4.4', 'Identify the difference in the activity of the heart during rest and while physically active.', 8093, []),
    ('PE.1.L.4.5', 'Discuss the physiological signs of physical activity.', 8094, []),
    ('PE.1.L.4.6', 'Identify how to properly flex and extend body parts to promote flexibility.', 8095, []),
    ('PE.1.L.4.7', 'Identify the food groups.', 8096, []),
    # Responsible Behaviors and Values (6)
    ('PE.1.R.5.1', 'List a benefit resulting from cooperation and sharing during physical activity.', 8137, []),
    ('PE.1.R.5.2', 'Use physical-activity space safely and properly.', 8138, []),
    ('PE.1.R.5.3', 'Demonstrate consideration of others while participating in physical activity.', 8139, []),
    ('PE.1.R.6.1', 'Identify physical-activity preferences.', 8156, []),
    ('PE.1.R.6.2', 'Identify feelings resulting from participation in physical activity.', 8157, []),
    ('PE.1.R.6.3', 'Identify the benefits of learning new movement skills.', 8158, []),
]


def to_objects(raw_rows):
    out = []
    for code, text, cid, clars in raw_rows:
        strand_code = code.split('.')[2]
        out.append({
            'key': f'pe/{code}',
            'subject': 'pe',
            'subjectName': 'Physical Education',
            'code': code,
            'text': text,
            'kind': 'hands-on',
            'strand': STRANDS[strand_code],
            'cluster': None,
            'clarifications': list(clars),
            'examples': [],
            'cpalmsId': cid,
            'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{cid}',
            'peMode': 'guidance-and-parent-log-only',
            'verification': 'live-printstandard',
        })
    return out


def build_schema(k_codes, g1_codes):
    return {
        '$schema': 'https://json-schema.org/draft/2020-12/schema',
        '$id': 'https://gekeducation.local/schemas/pe-parent-activity-log/v1.1',
        'title': 'GEK PE Parent Activity Log Entry (Step 8 Portfolio Export Draft — Freeze 3)',
        'description': (
            'Draft schema for parent-entered Kindergarten and Grade 1 Physical Education activity log '
            'records exported in Step 8 portfolio archives. Guidance and logging only — NOT a mastery check, '
            'grade, or claim that every state\'s PE obligations are met (D10 New York remains unverified). '
            'Enforces published grade-matched benchmark codes and format-validated UTC timestamps in JSON Schema '
            '(Ajv Draft 2020-12 strict-compatible). Pair with validate_log.mjs for cross-field self-reference '
            '(supersedesEntryId !== entryId), runtime calendar validation when JSON Schema format assertions are off, '
            'and double-counting prevention: portfolio totals count only recordState "active" entries, every target '
            'referenced by a non-voided entry\'s supersedesEntryId must have recordState "superseded", and at most '
            'one non-voided entry may supersede any given entryId (linear chains, no forks).'
        ),
        'type': 'object',
        'additionalProperties': False,
        'required': [
            'schemaVersion',
            'entryId',
            'learnerGrade',
            'activityDate',
            'category',
            'activityTitle',
            'durationMinutes',
            'intensity',
            'setting',
            'equipment',
            'adultSupervised',
            'benchmarkCodes',
            'parentConfirmed',
            'recordedAt',
            'recordState',
        ],
        'properties': {
            'schemaVersion': {'const': '1.1.0'},
            'entryId': {
                'type': 'string',
                'minLength': 1,
                'maxLength': 64,
                'pattern': '^[a-zA-Z0-9_-]+$',
            },
            'learnerGrade': {
                'type': 'integer',
                'enum': [0, 1],
                'description': '0 = Kindergarten, 1 = Grade 1. Extensible to 2-5 in future versions.',
            },
            'activityDate': {
                'type': 'string',
                'format': 'date',
                'pattern': r'^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$',
                'description': 'Calendar-valid date the activity occurred (YYYY-MM-DD). Validate with format assertions and validate_log.mjs.',
            },
            'category': {
                'type': 'string',
                'enum': [
                    'locomotor-gross-motor',
                    'manipulative-ball-skills',
                    'balance-rolling-weight-transfer',
                    'creative-movement-dance',
                    'water-safety-and-skills',
                    'home-and-roadway-safety',
                    'active-play-cardio-fitness',
                    'flexibility-strength-warmup-cooldown',
                    'healthy-habits-fuel-hydration',
                    'cooperation-respect-sportsmanship',
                ],
            },
            'activityTitle': {
                'type': 'string',
                'minLength': 1,
                'maxLength': 120,
                'description': 'Short description without third-party names, school names, or home addresses.',
            },
            'durationMinutes': {'type': 'integer', 'minimum': 1, 'maximum': 360},
            'intensity': {'type': 'string', 'enum': ['light', 'moderate', 'vigorous']},
            'setting': {
                'type': 'string',
                'enum': [
                    'home-indoor',
                    'home-yard-or-porch',
                    'public-park-or-trail',
                    'pool-lifeguard-or-certified-lesson',
                    'dry-land-safety-talk',
                    'community-program-parent-led',
                    'other-safe-setting',
                ],
            },
            'equipment': {
                'type': 'string',
                'enum': ['none', 'household-soft-items', 'basic-sports-gear', 'adaptive-equipment'],
            },
            'adultSupervised': {
                'type': 'boolean',
                'const': True,
                'description': 'Parent/trusted adult supervision is required for logged K-1 physical activities, especially water and roadway safety.',
            },
            'waterSafetyCheck': {
                'type': 'object',
                'additionalProperties': False,
                'description': 'Optional; recommended whenever category is water-safety-and-skills.',
                'properties': {
                    'mode': {
                        'type': 'string',
                        'enum': ['dry-land-discussion', 'arms-reach-supervised-pool', 'certified-swim-lesson'],
                    },
                    'lifeguardPresent': {'type': 'boolean'},
                    'notes': {'type': 'string', 'maxLength': 240},
                },
            },
            'benchmarkCodes': {
                'type': 'array',
                'minItems': 1,
                'maxItems': 6,
                'uniqueItems': True,
                'items': {
                    'type': 'string',
                    'enum': k_codes + g1_codes,
                },
                'description': 'Required cross-reference to 1–6 published Florida PE.K.* (learnerGrade: 0) or PE.1.* (learnerGrade: 1) reference codes; NOT a mastery claim. Grade matching is enforced via allOf/if/then/else.',
            },
            'adaptationsUsed': {
                'type': 'string',
                'maxLength': 240,
                'description': 'Optional inclusive/sensory/mobility modification notes (e.g., seated tossing, foam ball, visual cue cards, Access Points Pa/Su/In).',
            },
            'learnerReflection': {
                'type': 'string',
                'maxLength': 240,
                'description': 'Optional child-dictated feeling or favorite part (supports PE.K.R.6.1 and PE.1.R.6.2 without private identifiers).',
            },
            'parentNotes': {'type': 'string', 'maxLength': 400},
            'attachmentRefs': {
                'type': 'array',
                'maxItems': 4,
                'items': {
                    'type': 'object',
                    'additionalProperties': False,
                    'required': ['relativePath', 'sha256', 'mediaType'],
                    'properties': {
                        'relativePath': {
                            'type': 'string',
                            'minLength': 1,
                            'maxLength': 160,
                            'description': 'Bundle-relative path inside private Step 8 export archive (never a public URL).',
                        },
                        'sha256': {'type': 'string', 'pattern': '^[0-9a-f]{64}$'},
                        'mediaType': {
                            'type': 'string',
                            'enum': ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain'],
                        },
                    },
                },
                'description': 'Optional private attachments exported as actual files in Step 8 portfolio archives. Never required.',
            },
            'parentConfirmed': {'type': 'boolean', 'const': True},
            'recordedAt': {
                'type': 'string',
                'format': 'date-time',
                'pattern': r'^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d:[0-5]\dZ$',
                'description': 'Calendar-valid RFC 3339 UTC timestamp (YYYY-MM-DDTHH:MM:SSZ). Validate with format assertions (e.g. Ajv formats) and validate_log.mjs.',
            },
            'recordState': {
                'type': 'string',
                'enum': ['active', 'superseded', 'voided'],
                'description': 'Supports append-only redo/correction history for Step 8 portfolio integrity (never silently delete prior dated records). Only recordState "active" entries count toward portfolio totals and durations; any record targeted by a non-voided correction must be marked "superseded".',
            },
            'supersedesEntryId': {
                'type': 'string',
                'minLength': 1,
                'maxLength': 64,
                'pattern': '^[a-zA-Z0-9_-]+$',
                'description': 'Optional prior entryId replaced by this record. Must NOT equal entryId; must reference an existing entry of the same learnerGrade with no cycle; for non-voided records the target must have recordState "superseded" and at most one non-voided record may supersede the same target (enforced by validate_log.mjs to prevent double counting). To replace a voided record, add a new active entry without supersedesEntryId.',
            },
            'illustrativeExample': {
                'type': 'boolean',
                'description': 'Set true ONLY on documentation sample rows; omit or false on real family entries.',
            },
        },
        'allOf': [
            {
                'if': {
                    'properties': {'learnerGrade': {'const': 0}},
                    'required': ['learnerGrade'],
                },
                'then': {
                    'properties': {
                        'benchmarkCodes': {
                            'type': 'array',
                            'items': {'enum': k_codes},
                        },
                    },
                },
                'else': {
                    'properties': {
                        'benchmarkCodes': {
                            'type': 'array',
                            'items': {'enum': g1_codes},
                        },
                    },
                },
            },
        ],
    }


def main():
    os.makedirs(os.path.join(HERE, 'grade-k'), exist_ok=True)
    os.makedirs(os.path.join(HERE, 'grade-1'), exist_ok=True)

    k_objs = to_objects(K_ROWS)
    g1_objs = to_objects(G1_ROWS)
    k_codes = [r['code'] for r in k_objs]
    g1_codes = [r['code'] for r in g1_objs]

    with open(os.path.join(HERE, 'grade-k/pe-standards.json'), 'w', encoding='utf-8') as f:
        json.dump(k_objs, f, indent=2, ensure_ascii=False)
        f.write('\n')

    with open(os.path.join(HERE, 'grade-1/pe-standards.json'), 'w', encoding='utf-8') as f:
        json.dump(g1_objs, f, indent=2, ensure_ascii=False)
        f.write('\n')

    schema = build_schema(k_codes, g1_codes)
    with open(os.path.join(HERE, 'ACTIVITY_LOG_SCHEMA.json'), 'w', encoding='utf-8') as f:
        json.dump(schema, f, indent=2, ensure_ascii=False)
        f.write('\n')

    sources = {
        'checked': '2026-12-27',
        'author': 'ag',
        'tag': '[AG-SS]',
        'task': 'GK-G1-PE-GUIDANCE',
        'revision': 'freeze-3',
        'supersedesPacket': 'docs/handoffs/ag-gk-g1-pe-guidance-freeze-2/ (#4016, left untouched; original #4003 also untouched)',
        'addressesReview': '@chad #4031 (building on #4009)',
        'status': 'staged draft reference only; not installed into inputs/standards/, PLAN.md untouched, not parent-approved',
        'pePolicyNote': 'Per PLAN.md Step 3 & Step 8 and MARKETING_PLAN.md, PE has NO taught lessons, NO games, NO computer-graded quizzes, and NO mastery checks. It provides grade-level guidance and a parent activity log for the portfolio. All staged rows carry kind: "hands-on" and peMode: "guidance-and-parent-log-only".',
        'stateObligationDisclaimer': "PE activity logging is NOT a claim that every state's PE or reporting obligations are satisfied. New York PE obligations and whether a parent log suffices remain UNVERIFIED (docs/PLAN_DECISIONS.md D10).",
        'courses': [
            {
                'grade': 0,
                'label': 'Kindergarten',
                'courseNumber': '5015020',
                'courseTitle': 'Physical Education - Grade Kindergarten',
                'cpalmsCoursePreviewId': 22697,
                'cpalmsCourseUrl': 'https://www.cpalms.org/PreviewCourse/Preview/22697',
                'accessCourseNumber': '7715020',
                'currentVersion': '2024 and beyond (current)',
                'dateAdoptedOrRevised': '02/14',
                'benchmarkCount': len(k_objs),
                'livePrintStandardCount': len(k_objs),
                'searchVerifiedIdPendingCount': 0,
                'strands': {
                    'Movement Competency': sum(1 for r in k_objs if r['strand'] == 'Movement Competency'),
                    'Cognitive Abilities': sum(1 for r in k_objs if r['strand'] == 'Cognitive Abilities'),
                    'Lifetime Fitness': sum(1 for r in k_objs if r['strand'] == 'Lifetime Fitness'),
                    'Responsible Behaviors and Values': sum(1 for r in k_objs if r['strand'] == 'Responsible Behaviors and Values'),
                },
            },
            {
                'grade': 1,
                'label': 'Grade 1',
                'courseNumber': '5015030',
                'courseTitle': 'Physical Education - Grade 1',
                'cpalmsCoursePreviewId': 22698,
                'cpalmsCourseUrl': 'https://www.cpalms.org/PreviewCourse/Preview/22698',
                'accessCourseNumber': '7715025',
                'currentVersion': '2024 and beyond (current)',
                'dateAdoptedOrRevised': '02/14',
                'benchmarkCount': len(g1_objs),
                'livePrintStandardCount': len(g1_objs),
                'searchVerifiedIdPendingCount': 0,
                'strands': {
                    'Movement Competency': sum(1 for r in g1_objs if r['strand'] == 'Movement Competency'),
                    'Cognitive Abilities': sum(1 for r in g1_objs if r['strand'] == 'Cognitive Abilities'),
                    'Lifetime Fitness': sum(1 for r in g1_objs if r['strand'] == 'Lifetime Fitness'),
                    'Responsible Behaviors and Values': sum(1 for r in g1_objs if r['strand'] == 'Responsible Behaviors and Values'),
                },
            },
        ],
        'schemaCompatibility': {
            'matchesGrade2PeFormat': 'inputs/standards/standards.json (44 PE.2.* reference rows)',
            'sharedKeys': ['key', 'subject', 'subjectName', 'code', 'text', 'kind', 'strand', 'cluster', 'clarifications', 'examples', 'cpalmsId', 'cpalmsUrl'],
            'addedSafetyKeys': ['peMode', 'verification'],
            'inputsStandardsTouched': False,
        },
        'method': (
            'All 83/83 benchmarks (40/40 K Course #22697/5015020 + 43/43 G1 Course #22698/5015030) '
            'live-verified verbatim via CPALMS PreviewStandard/PrintStandard/<id> using concierge_browse on 2026-12-27 '
            '(including the 14 K IDs recovered by @chad #4009: PE.K.M.1.1..13 = 7624,7628,7630,7634,7636,7638,7641,7644,7647,7649,7650,7657,7659 and PE.K.C.2.1 = 7897).'
        ),
        'pendingInteractiveCpalmsIdLookup': [],
        'wordingReviewNotes': [
            'Resolved in Freeze 2 (#4009): PE.K.M.1.10 verbatim from CPALMS PrintStandard/7649 (Course #22697, 2024 and beyond): "Perform a creative-movement sequence with a clear beginning balance, at least one movement and a clear ending shape." Card 3 in GUIDANCE_GRADE_K.md updated to match.',
            'PE.K.M.1.14 does not exist on CPALMS; Kindergarten Movement Competency ends at PE.K.M.1.13 (Grade 1 adds PE.1.M.1.14).',
        ],
        'liveVerifiedEntries': [
            {
                'code': r['code'],
                'cpalmsId': r['cpalmsId'],
                'printUrl': f"https://www.cpalms.org/PreviewStandard/PrintStandard/{r['cpalmsId']}",
                'previewUrl': r['cpalmsUrl'],
                'status': 'State Board Approved',
            }
            for r in k_objs + g1_objs
        ],
    }

    with open(os.path.join(HERE, 'SOURCES.json'), 'w', encoding='utf-8') as f:
        json.dump(sources, f, indent=2, ensure_ascii=False)
        f.write('\n')

    print(f'K: {len(k_objs)} rows ({len(k_objs)} live PrintStandard, 0 pending ID)')
    print(f'G1: {len(g1_objs)} rows ({len(g1_objs)} live PrintStandard, 0 pending ID)')
    print(f'Total: {len(k_objs) + len(g1_objs)} rows; schema enums: K={len(k_codes)}, G1={len(g1_codes)}')


if __name__ == '__main__':
    main()
