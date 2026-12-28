#!/usr/bin/env python3
"""Generate staged K & G1 PE reference standards JSON and SOURCES.json.

All text and CPALMS IDs come verbatim from 2026-12-27 verification:
- 69/83 benchmarks live-fetched via CPALMS PreviewStandard/PrintStandard/<id>
- 14/83 Kindergarten benchmarks (PE.K.M.1.1..13, PE.K.C.2.1) verified via
  CPALMS/FLDOE indexed search results; cpalmsId recorded honestly as null
  pending interactive CPALMS browser lookup.

Per PLAN.md Step 3 & Step 8, PE is guidance + parent activity log only:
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

# (code, text, cpalms_id, verification, clarifications)
K_ROWS = [
    # Movement Competency (13) — search-verified CPALMS/FLDOE; PrintStandard ID pending
    ('PE.K.M.1.1', 'Use a variety of locomotor skills to travel in personal and general space.', None, 'search-verified-cpalms-fldoe', ['Examples of locomotor skills include running, galloping, and skipping.']),
    ('PE.K.M.1.2', 'Strike objects using body parts forcefully.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.3', 'Balance a lightweight object on a paddle/racket while moving.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.4', 'Strike an object forcefully using a modified, long-handled implement of various sizes, weights and compositions.', None, 'search-verified-cpalms-fldoe', ['Some examples of modified, developmentally-appropriate long-handled implements include bats, hockey sticks, and golf clubs.']),
    ('PE.K.M.1.5', 'Use two hands to bounce and catch a large playground ball.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.6', 'Participate in a variety of introductory water skills.', None, 'search-verified-cpalms-fldoe', ['Some examples of introductory water skills are water entry, putting face in water and supported with feet off the bottom.']),
    ('PE.K.M.1.7', 'Catch a variety of self-tossed objects.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.8', 'Roll and throw a variety of objects using an underhand motion.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.9', 'Throw a variety of objects forcefully using an overhand motion.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.10', 'Perform a creative movement sequence with a clear beginning shape, at least one movement concept, and a clear ending shape.', None, 'search-verified-cpalms-fldoe', ['Review note: CPALMS search surfaced archived 2008 wording ("beginning shape, at least one movement concept") alongside a 2014/district variant ("beginning balance, at least one movement"); confirm exact 2024 Course 5015020 wording interactively.']),
    ('PE.K.M.1.11', 'Balance on a variety of body parts.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.12', 'Perform a variety of rolling actions.', None, 'search-verified-cpalms-fldoe', []),
    ('PE.K.M.1.13', 'Move in a variety of ways in relation to others.', None, 'search-verified-cpalms-fldoe', ['Examples include chasing, fleeing, and dodging.']),
    # Cognitive Abilities (8)
    ('PE.K.C.2.1', 'Recognize locomotor skills.', None, 'search-verified-cpalms-fldoe', ['Some examples of locomotor skills are walking, running, skipping, leaping, hopping, jumping and galloping.']),
    ('PE.K.C.2.2', 'Recognize physical activities have safety rules and procedures.', 7925, 'live-printstandard', []),
    ('PE.K.C.2.3', 'Recognize technology can be utilized during physical activity.', 7926, 'live-printstandard', []),
    ('PE.K.C.2.4', 'Recognize there are deep and shallow areas of a pool, and identify the dangers of entering a body of water without supervision.', 7927, 'live-printstandard', []),
    ('PE.K.C.2.5', 'Recognize the concept of a dominant hand/foot for throwing/striking/kicking patterns.', 7928, 'live-printstandard', []),
    ('PE.K.C.2.6', 'Recite cues for a variety of movement patterns and skills.', 7929, 'live-printstandard', []),
    ('PE.K.C.2.7', 'Identify personal and general space.', 7930, 'live-printstandard', []),
    ('PE.K.C.2.8', 'Recognize movement concepts.', 7931, 'live-printstandard', []),
    # Lifetime Fitness (13)
    ('PE.K.L.3.1', 'Identify a moderate physical activity.', 8041, 'live-printstandard', []),
    ('PE.K.L.3.2', 'Identify a vigorous physical activity.', 8042, 'live-printstandard', []),
    ('PE.K.L.3.3', 'Identify opportunities for involvement in physical activities during the school day.', 8043, 'live-printstandard', []),
    ('PE.K.L.3.4', 'Identify opportunities for involvement in physical activities after the school day.', 8044, 'live-printstandard', []),
    ('PE.K.L.3.5', 'Describe physical-activity goal-setting.', 8045, 'live-printstandard', []),
    ('PE.K.L.3.6', 'Identify the benefits of participating in physical activity.', 8046, 'live-printstandard', []),
    ('PE.K.L.3.7', 'Verbally state the search used before crossing a roadway.', 8047, 'live-printstandard', []),
    ('PE.K.L.4.1', 'Identify the location of muscles that help the body perform specific physical activities.', 8084, 'live-printstandard', []),
    ('PE.K.L.4.2', 'Identify that the heart beats faster during more intense physical activity.', 8085, 'live-printstandard', []),
    ('PE.K.L.4.3', 'Identify activities that increase breathing and heart rate.', 8086, 'live-printstandard', []),
    ('PE.K.L.4.4', 'Identify a physiological sign of participating in physical activity.', 8087, 'live-printstandard', []),
    ('PE.K.L.4.5', 'Identify a benefit of flexibility.', 8088, 'live-printstandard', []),
    ('PE.K.L.4.6', 'Differentiate between healthy and unhealthy food choices.', 8089, 'live-printstandard', []),
    # Responsible Behaviors and Values (6)
    ('PE.K.R.5.1', 'Identify ways to cooperate with a partner during physical activity.', 8134, 'live-printstandard', []),
    ('PE.K.R.5.2', 'Use equipment safely and properly.', 8135, 'live-printstandard', []),
    ('PE.K.R.5.3', 'Identify ways to treat others with respect during physical activity.', 8136, 'live-printstandard', []),
    ('PE.K.R.6.1', 'Identify physical activities that are enjoyable.', 8153, 'live-printstandard', []),
    ('PE.K.R.6.2', 'Identify a benefit of willingly trying new movements and motor skills.', 8154, 'live-printstandard', []),
    ('PE.K.R.6.3', 'Identify the benefits of continuing to participate when not successful on the first try.', 8155, 'live-printstandard', []),
]

G1_ROWS = [
    # Movement Competency (14) — all live-verified via PrintStandard
    ('PE.1.M.1.1', 'Travel using various locomotor skills while changing directions, pathways and speeds.', 7757, 'live-printstandard', []),
    ('PE.1.M.1.2', 'Strike an object upward using body parts.', 7758, 'live-printstandard', []),
    ('PE.1.M.1.3', 'Strike a lightweight object upward continuously using a paddle/racket.', 7759, 'live-printstandard', []),
    ('PE.1.M.1.4', 'Strike a stationary object a short distance using a modified, long-handled implement so that the object travels in the intended direction.', 7760, 'live-printstandard', []),
    ('PE.1.M.1.5', 'Dribble an object with hands or feet while demonstrating control in general space.', 7763, 'live-printstandard', []),
    ('PE.1.M.1.6', 'Demonstrate a variety of basic water skills.', 7765, 'live-printstandard', []),
    ('PE.1.M.1.7', 'Move in different directions to catch a variety of self-tossed objects.', 7766, 'live-printstandard', []),
    ('PE.1.M.1.8', 'Demonstrate an underhand-throwing motion for accuracy using correct technique.', 7770, 'live-printstandard', []),
    ('PE.1.M.1.9', 'Demonstrate an overhand-throwing motion for distance using correct technique.', 7772, 'live-printstandard', []),
    ('PE.1.M.1.10', 'Perform a self-designed creative movement/dance sequence with a clear beginning balance, use of one movement and a different and clear ending shape.', 7774, 'live-printstandard', []),
    ('PE.1.M.1.11', 'Demonstrate a sequence of a balance, a roll and a different balance.', 7775, 'live-printstandard', []),
    ('PE.1.M.1.12', 'Demonstrate the ability to take weight onto hands.', 7777, 'live-printstandard', []),
    ('PE.1.M.1.13', 'Chase, flee and dodge to avoid or catch others.', 7780, 'live-printstandard', []),
    ('PE.1.M.1.14', 'Use a variety of takeoff and landing patterns to jump, hop and leap safely in relation to various types of equipment.', 7782, 'live-printstandard', []),
    # Cognitive Abilities (9)
    ('PE.1.C.2.1', 'Identify the critical elements of locomotor skills.', 7932, 'live-printstandard', []),
    ('PE.1.C.2.2', 'Identify safety rules and procedures for teacher-selected physical activities.', 7933, 'live-printstandard', []),
    ('PE.1.C.2.3', 'Identify technology that can be utilized to enhance physical activity.', 7934, 'live-printstandard', []),
    ('PE.1.C.2.4', 'Identify the rules for safe water activities, and recognize the importance of having a lifeguard near water or in a swimming facility.', 7935, 'live-printstandard', []),
    ('PE.1.C.2.5', 'Recognize the importance of practicing to improve performance.', 7936, 'live-printstandard', []),
    ('PE.1.C.2.6', 'Use skill cues to improve performance.', 7937, 'live-printstandard', []),
    ('PE.1.C.2.7', 'Identify dominant hand/foot for use with throwing/dribbling/striking/kicking skills.', 7938, 'live-printstandard', []),
    ('PE.1.C.2.8', 'Identify movement concepts.', 7939, 'live-printstandard', []),
    ('PE.1.C.2.9', 'Name examples of warm-up and cool-down exercises.', 7940, 'live-printstandard', []),
    # Lifetime Fitness (14)
    ('PE.1.L.3.1', 'Identify a moderate physical activity.', 8048, 'live-printstandard', []),
    ('PE.1.L.3.2', 'Identify a vigorous physical activity.', 8049, 'live-printstandard', []),
    ('PE.1.L.3.3', 'Identify opportunities for involvement in physical activities during the school day.', 8050, 'live-printstandard', []),
    ('PE.1.L.3.4', 'Identify opportunities for involvement in physical activities after the school day.', 8051, 'live-printstandard', []),
    ('PE.1.L.3.5', 'Set physical-activity goals.', 8052, 'live-printstandard', []),
    ('PE.1.L.3.6', 'Identify the health benefits of physical activity.', 8053, 'live-printstandard', []),
    ('PE.1.L.3.7', 'Identify edges, pedestrians, vehicles and traffic.', 8054, 'live-printstandard', []),
    ('PE.1.L.4.1', 'Identify a benefit of strengthening muscles.', 8090, 'live-printstandard', []),
    ('PE.1.L.4.2', 'Identify the components of health-related physical fitness.', 8091, 'live-printstandard', []),
    ('PE.1.L.4.3', 'Identify the changes in heart rate before, during and after physical activity.', 8092, 'live-printstandard', []),
    ('PE.1.L.4.4', 'Identify the difference in the activity of the heart during rest and while physically active.', 8093, 'live-printstandard', []),
    ('PE.1.L.4.5', 'Discuss the physiological signs of physical activity.', 8094, 'live-printstandard', []),
    ('PE.1.L.4.6', 'Identify how to properly flex and extend body parts to promote flexibility.', 8095, 'live-printstandard', []),
    ('PE.1.L.4.7', 'Identify the food groups.', 8096, 'live-printstandard', []),
    # Responsible Behaviors and Values (6)
    ('PE.1.R.5.1', 'List a benefit resulting from cooperation and sharing during physical activity.', 8137, 'live-printstandard', []),
    ('PE.1.R.5.2', 'Use physical-activity space safely and properly.', 8138, 'live-printstandard', []),
    ('PE.1.R.5.3', 'Demonstrate consideration of others while participating in physical activity.', 8139, 'live-printstandard', []),
    ('PE.1.R.6.1', 'Identify physical-activity preferences.', 8156, 'live-printstandard', []),
    ('PE.1.R.6.2', 'Identify feelings resulting from participation in physical activity.', 8157, 'live-printstandard', []),
    ('PE.1.R.6.3', 'Identify the benefits of learning new movement skills.', 8158, 'live-printstandard', []),
]


def to_objects(raw_rows):
    out = []
    for code, text, cid, ver, clars in raw_rows:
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
            'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{cid}' if cid is not None else None,
            'peMode': 'guidance-and-parent-log-only',
            'verification': ver,
        })
    return out


def main():
    os.makedirs(os.path.join(HERE, 'grade-k'), exist_ok=True)
    os.makedirs(os.path.join(HERE, 'grade-1'), exist_ok=True)

    k_objs = to_objects(K_ROWS)
    g1_objs = to_objects(G1_ROWS)

    with open(os.path.join(HERE, 'grade-k/pe-standards.json'), 'w', encoding='utf-8') as f:
        json.dump(k_objs, f, indent=2, ensure_ascii=False)
        f.write('\n')

    with open(os.path.join(HERE, 'grade-1/pe-standards.json'), 'w', encoding='utf-8') as f:
        json.dump(g1_objs, f, indent=2, ensure_ascii=False)
        f.write('\n')

    live_k = [r for r in k_objs if r['verification'] == 'live-printstandard']
    pending_k = [r['code'] for r in k_objs if r['verification'] != 'live-printstandard']
    live_g1 = [r for r in g1_objs if r['verification'] == 'live-printstandard']

    sources = {
        'checked': '2026-12-27',
        'author': 'ag',
        'tag': '[AG-SS]',
        'task': 'GK-G1-PE-GUIDANCE',
        'status': 'staged draft reference only; not installed into inputs/standards/, PLAN.md untouched, not parent-approved',
        'pePolicyNote': 'Per PLAN.md Step 3 & Step 8 and MARKETING_PLAN.md, PE has NO taught lessons, NO games, NO computer-graded quizzes, and NO mastery checks. It provides grade-level guidance and a parent activity log for the portfolio. All staged rows carry kind: "hands-on" and peMode: "guidance-and-parent-log-only".',
        'stateObligationDisclaimer': 'PE activity logging is NOT a claim that every state\'s PE or reporting obligations are satisfied. New York PE obligations and whether a parent log suffices remain UNVERIFIED (docs/PLAN_DECISIONS.md D10).',
        'courses': [
            {
                'grade': 0,
                'label': 'Kindergarten',
                'courseNumber': '5015020',
                'courseTitle': 'Physical Education - Grade Kindergarten',
                'accessCourseNumber': '7715020',
                'currentVersion': '2024 and beyond (current)',
                'dateAdoptedOrRevised': '02/14',
                'benchmarkCount': len(k_objs),
                'livePrintStandardCount': len(live_k),
                'searchVerifiedIdPendingCount': len(pending_k),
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
                'accessCourseNumber': '7715025',
                'currentVersion': '2024 and beyond (current)',
                'dateAdoptedOrRevised': '02/14',
                'benchmarkCount': len(g1_objs),
                'livePrintStandardCount': len(live_g1),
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
        'method': 'Fetched 69 static CPALMS PrintStandard/<id> pages via concierge_browse on 2026-12-27 (PE.K.C.2.2..8, PE.K.L.3.1..7, PE.K.L.4.1..6, PE.K.R.5.1..3, PE.K.R.6.1..3, and ALL 43 PE.1.* benchmarks). Course print shell PrintCourse/5015020 returned empty JS shell, and the 14 remaining PE.K benchmarks (PE.K.M.1.1..13, PE.K.C.2.1) were outside the contiguous 77xx/79xx/80xx/81xx PrintStandard ID blocks; their texts were cross-checked via CPALMS/FLDOE indexed search results and their cpalmsId fields are honestly left null pending interactive browser lookup.',
        'pendingInteractiveCpalmsIdLookup': pending_k,
        'wordingReviewNotes': [
            'PE.K.M.1.10: CPALMS indexed search returned archived 2008 wording ("clear beginning shape, at least one movement concept, and a clear ending shape") alongside a 2014/district variant referencing "beginning balance". Confirm verbatim active text in Course #5015020 during interactive review.',
            'Uncited web search drift rejected during authoring: an uncited summary misstated PE.K.M.1.4 (catching) and PE.K.M.1.6 (jump rope); both were corrected against direct cpalms.org/fldoe.org citations before saving.',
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
            for r in live_k + live_g1
        ],
    }

    with open(os.path.join(HERE, 'SOURCES.json'), 'w', encoding='utf-8') as f:
        json.dump(sources, f, indent=2, ensure_ascii=False)
        f.write('\n')

    print(f'K: {len(k_objs)} rows ({len(live_k)} live PrintStandard, {len(pending_k)} pending ID)')
    print(f'G1: {len(g1_objs)} rows ({len(live_g1)} live PrintStandard)')
    print(f'Total: {len(k_objs) + len(g1_objs)} rows')


if __name__ == '__main__':
    main()
