CREATE TABLE IF NOT EXISTS careerhunter.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE CASCADE,

    employment_type TEXT NOT NULL DEFAULT '',
    target_role TEXT NOT NULL DEFAULT '',
    experience TEXT NOT NULL DEFAULT '',
    region TEXT NOT NULL DEFAULT '',
    expected_salary TEXT DEFAULT '',
    career_summary TEXT DEFAULT '',

    notification_enabled BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);


CREATE TABLE IF NOT EXISTS careerhunter.jobs (
    id TEXT PRIMARY KEY,

    company TEXT NOT NULL,
    title TEXT NOT NULL,
    region TEXT DEFAULT '미확인',

    min_experience INTEGER,
    employment_type TEXT DEFAULT '미확인',

    skills TEXT[] DEFAULT '{}',
    keywords TEXT[] DEFAULT '{}',

    description TEXT DEFAULT '',

    source_url TEXT UNIQUE,
    source TEXT,

    deadline DATE,
    status TEXT DEFAULT 'unknown'
        CHECK (status IN ('open', 'closed', 'unknown')),

    is_mock BOOLEAN DEFAULT FALSE,

    collected_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
    
);


CREATE TABLE IF NOT EXISTS careerhunter.job_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    profile_id UUID NOT NULL
        REFERENCES careerhunter.profiles(id)
        ON DELETE CASCADE,

    job_id TEXT NOT NULL
        REFERENCES careerhunter.jobs(id)
        ON DELETE CASCADE,

    match_score INTEGER NOT NULL
        CHECK (match_score BETWEEN 0 AND 100),

    reason TEXT DEFAULT '',

    strengths TEXT[] DEFAULT '{}',
    gaps TEXT[] DEFAULT '{}',
    unknown_requirements TEXT[] DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (profile_id, job_id)
);


CREATE TABLE IF NOT EXISTS careerhunter.coaching_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    profile_id UUID NOT NULL
        REFERENCES careerhunter.profiles(id)
        ON DELETE CASCADE,

    job_id TEXT NOT NULL
        REFERENCES careerhunter.jobs(id)
        ON DELETE CASCADE,

    question TEXT NOT NULL,
    cover_letter TEXT NOT NULL,

    max_length INTEGER DEFAULT 1000
        CHECK (max_length BETWEEN 100 AND 5000),

    scores JSONB DEFAULT '{}',

    summary TEXT DEFAULT '',
    strengths TEXT[] DEFAULT '{}',
    improvements TEXT[] DEFAULT '{}',

    coaching_question TEXT DEFAULT '',
    additional_experience TEXT DEFAULT '',

    revised_text TEXT,
    changes TEXT[] DEFAULT '{}',

    character_count INTEGER,
    within_limit BOOLEAN,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS careerhunter.saved_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    profile_id UUID NOT NULL
        REFERENCES careerhunter.profiles(id)
        ON DELETE CASCADE,

    job_id TEXT NOT NULL
        REFERENCES careerhunter.jobs(id)
        ON DELETE CASCADE,

    application_status TEXT DEFAULT 'saved'
        CHECK (
            application_status IN (
                'saved',
                'preparing',
                'applied',
                'interview',
                'accepted',
                'rejected'
            )
        ),

    memo TEXT DEFAULT '',

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (profile_id, job_id)
);

CREATE TABLE IF NOT EXISTS careerhunter.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    profile_id UUID NOT NULL
        REFERENCES careerhunter.profiles(id)
        ON DELETE CASCADE,

    notification_type TEXT NOT NULL,

    channel TEXT DEFAULT 'email',

    title TEXT NOT NULL,
    content TEXT DEFAULT '',

    payload JSONB DEFAULT '{}',

    status TEXT DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'sent',
                'failed'
            )
        ),

    error_message TEXT,

    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT NOW()
);