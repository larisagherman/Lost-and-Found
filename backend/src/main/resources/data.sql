-- Keep the database constraint aligned with the current report statuses.
-- Historical terminal statuses become COMPLETED; OPEN reports stay OPEN.
ALTER TABLE item_report
    DROP CONSTRAINT IF EXISTS item_report_item_report_status_check;

UPDATE item_report
SET item_report_status = 'COMPLETED'
WHERE item_report_status IN ('RESOLVED', 'CLOSED');

ALTER TABLE item_report
    ADD CONSTRAINT item_report_item_report_status_check
    CHECK (item_report_status IN ('OPEN', 'COMPLETED'));

-- Institutions
INSERT INTO institution (name, code, is_active)
VALUES
    ('The Polytechnic University of Timisoara', 'UPT', TRUE),
    ('West University of Timisoara', 'UVT', TRUE)
ON CONFLICT (code) DO NOTHING;

-- Faculties are linked by institution code, so these rows do not depend on generated IDs.
INSERT INTO faculty (name, code, institution_id)
SELECT seed.name, seed.code, institution.id
FROM (VALUES
    ('Faculty of Architecture and Urban Planning', 'UPT-AC', 'UPT'),
    ('Faculty of Automation and Computers', 'UPT-ACCT', 'UPT'),
    ('Faculty of Civil Engineering', 'UPT-C', 'UPT'),
    ('Faculty of Communication Sciences', 'UPT-COM', 'UPT'),
    ('Faculty of Electrical and Power Engineering', 'UPT-ET', 'UPT'),
    ('Faculty of Electronics, Telecommunications and Information Technologies', 'UPT-ETC', 'UPT'),
    ('Faculty of Hydrotechnical Engineering', 'UPT-H', 'UPT'),
    ('Faculty of Industrial Chemistry and Environmental Engineering', 'UPT-IC', 'UPT'),
    ('Faculty of Management in Production and Transportation', 'UPT-MPT', 'UPT'),
    ('Faculty of Mechanical Engineering', 'UPT-MEC', 'UPT'),
    ('Faculty of Transportation', 'UPT-TR', 'UPT'),
    ('Faculty of Economics and Business Administration', 'UVT-FEAA', 'UVT'),
    ('Faculty of Law', 'UVT-FL', 'UVT'),
    ('Faculty of Letters, History and Theology', 'UVT-FLHT', 'UVT'),
    ('Faculty of Mathematics and Computer Science', 'UVT-FMI', 'UVT'),
    ('Faculty of Physics', 'UVT-FIZ', 'UVT'),
    ('Faculty of Political Sciences, Philosophy and Communication Sciences', 'UVT-FSPC', 'UVT'),
    ('Faculty of Sociology and Psychology', 'UVT-FSP', 'UVT'),
    ('Faculty of Chemistry, Biology and Geography', 'UVT-CBG', 'UVT')
) AS seed(name, code, institution_code)
JOIN institution ON institution.code = seed.institution_code
ON CONFLICT (code) DO NOTHING;

-- Demo accounts. Students and admins must exist here to request email login links.
INSERT INTO users (display_name, email, role, institution_id, faculty_id)
SELECT seed.display_name,
       seed.email,
       seed.role,
       institution.id,
       faculty.id
FROM (VALUES
    ('Ana Popescu', 'ana.popescu@student.upt.ro', 'STUDENT', 'UPT', 'UPT-ACCT'),
    ('Mihai Ionescu', 'mihai.ionescu@student.upt.ro', 'STUDENT', 'UPT', 'UPT-ETC'),
    ('Elena Stan', 'elena.stan@student.uvt.ro', 'STUDENT', 'UVT', 'UVT-FMI'),
    ('Vlad Dumitrescu', 'vlad.dumitrescu@student.uvt.ro', 'STUDENT', 'UVT', 'UVT-FEAA'),
    ('UPT Lost and Found Admin', 'lostfound.admin@upt.ro', 'ADMIN', 'UPT', NULL),
    ('UVT Lost and Found Admin', 'lostfound.admin@uvt.ro', 'ADMIN', 'UVT', NULL)
) AS seed(display_name, email, role, institution_code, faculty_code)
JOIN institution ON institution.code = seed.institution_code
LEFT JOIN faculty ON faculty.code = seed.faculty_code
    AND faculty.institution_id = institution.id
ON CONFLICT (email) DO NOTHING;

-- Demo reports. Each linked lost/found pair is reported by different students,
-- so the owner of the lost report can claim the other student's found report.
-- The verification clue is intentionally absent from public item_details.
INSERT INTO item_report (
    reporter_id,
    item_name,
    item_details,
    private_verification_details,
    category,
    colour,
    brand,
    location,
    incident_at,
    item_report_type,
    item_report_status,
    created_at
)
SELECT reporter.id,
       seed.item_name,
       seed.item_details,
       seed.private_verification_details,
       seed.category,
       seed.colour,
       seed.brand,
       seed.location,
       seed.incident_at,
       seed.item_report_type,
       seed.item_report_status,
       seed.created_at
FROM (VALUES
    -- UPT linked-claim demo: Ana lost these keys; Mihai found them.
    ('Keyring with three keys', 'Three silver keys on a metal ring; one key has a square head.', NULL, 'PERSONAL_BELONGINGS', 'Silver', NULL, 'UPT Faculty of Automation and Computers, room 204', TIMESTAMP '2026-12-01 08:15:00', 'LOST', 'OPEN', TIMESTAMP '2026-12-01 08:35:00', 'ana.popescu@student.upt.ro'),
    ('Silver keys', 'Three silver keys on a metal ring.', 'The keyring has a red fabric loop with a visibly frayed end.', 'PERSONAL_BELONGINGS', 'Silver', NULL, 'UPT Faculty of Automation and Computers, room 204', TIMESTAMP '2026-12-01 11:10:00', 'FOUND', 'OPEN', TIMESTAMP '2026-12-01 11:30:00', 'mihai.ionescu@student.upt.ro'),

    -- UPT unmatched lost report: useful for showing My Reports and editing/closing.
    ('Black laptop', '15-inch Lenovo laptop with a small round sticker on the lid.', NULL, 'ELECTRONICS', 'Black', 'Lenovo', 'UPT Library, first floor', TIMESTAMP '2026-12-02 10:20:00', 'LOST', 'OPEN', TIMESTAMP '2026-12-02 10:40:00', 'ana.popescu@student.upt.ro'),

    -- UPT found item with no matching lost report: claims can omit lostItemReportId.
    ('Student ID card', 'Student ID card found near the UPT main entrance.', 'Admin: verify the printed name and photo in person. Do not request or store the full ID number.', 'DOCUMENTS', NULL, NULL, 'UPT main entrance', TIMESTAMP '2026-12-03 09:00:00', 'FOUND', 'OPEN', TIMESTAMP '2026-12-03 09:20:00', 'lostfound.admin@upt.ro'),

    -- UVT linked-claim demo: Elena lost these earbuds; Vlad found them.
    ('Wireless earbuds case', 'White Samsung earbuds with their charging case.', NULL, 'ELECTRONICS', 'White', 'Samsung', 'UVT cafeteria', TIMESTAMP '2026-12-04 09:00:00', 'LOST', 'OPEN', TIMESTAMP '2026-12-04 09:15:00', 'elena.stan@student.uvt.ro'),
    ('Wireless earbuds', 'White Samsung earbuds and charging case found in the cafeteria.', 'There is a small crescent-shaped scratch on the inside of the charging-case lid.', 'ELECTRONICS', 'White', 'Samsung', 'UVT cafeteria', TIMESTAMP '2026-12-04 10:30:00', 'FOUND', 'OPEN', TIMESTAMP '2026-12-04 10:50:00', 'vlad.dumitrescu@student.uvt.ro'),

    -- Second UVT linked pair: Vlad lost the bottle; Elena found it.
    ('Metal water bottle', 'Red Hydro Flask metal bottle.', NULL, 'PERSONAL_BELONGINGS', 'Red', 'Hydro Flask', 'UVT Library reading room', TIMESTAMP '2026-12-05 13:15:00', 'LOST', 'OPEN', TIMESTAMP '2026-12-05 13:30:00', 'vlad.dumitrescu@student.uvt.ro'),
    ('Red water bottle', 'Red Hydro Flask bottle found in the library reading room.', 'There is a small crescent-shaped dent on the underside near the rim.', 'PERSONAL_BELONGINGS', 'Red', 'Hydro Flask', 'UVT Library reading room', TIMESTAMP '2026-12-05 14:00:00', 'FOUND', 'OPEN', TIMESTAMP '2026-12-05 14:20:00', 'elena.stan@student.uvt.ro'),

    -- UVT unmatched lost report for report-management demonstration.
    ('Blue student backpack', 'Blue Eastpak backpack with two notebooks and a water bottle inside.', NULL, 'BAGS', 'Blue', 'Eastpak', 'UVT Central Building, room 214', TIMESTAMP '2026-12-06 15:00:00', 'LOST', 'OPEN', TIMESTAMP '2026-12-06 15:15:00', 'elena.stan@student.uvt.ro')
) AS seed(
    item_name,
    item_details,
    private_verification_details,
    category,
    colour,
    brand,
    location,
    incident_at,
    item_report_type,
    item_report_status,
    created_at,
    reporter_email
)
JOIN users reporter ON reporter.email = seed.reporter_email
WHERE NOT EXISTS (
    SELECT 1
    FROM item_report existing
    WHERE existing.item_name = seed.item_name
      AND existing.location = seed.location
      AND existing.incident_at = seed.incident_at
      AND existing.item_report_type = seed.item_report_type
);

-- Claims are deliberately not seeded. Submit them during the demo so the
-- teacher can see PENDING -> APPROVED/REJECTED -> COMPLETED/CANCELLED live.
-- MatchItem rows are also not seeded: the current API does not expose a way
-- for students to retrieve suggested matches. The claim request explicitly
-- carries the optional lostItemReportId instead.
