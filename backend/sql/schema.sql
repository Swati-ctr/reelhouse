CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE titles(
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    external_id TEXT NOT NULL,
    type VARCHAR(10) NOT NULL CHECK (type IN('movie','album')),
    name VARCHAR(255) NOT NULL ,
    year INTEGER ,
    poster_url TEXT,
    UNIQUE (type, external_id)
);
CREATE TABLE reviews (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    title_id INTEGER NOT NULL REFERENCES titles(id),
    rating INTEGER CHECK(rating BETWEEN 1 AND 5),
    review TEXT
    is_anonymous BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);