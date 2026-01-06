# This is a "This or That" voting application

## Quick Start

### 1. Set up environment variables

Copy the example env file and fill in your Supabase credentials:

```bash
cp .env.local.example .env.local
```

Then edit `.env.local` and add your Supabase credentials from https://supabase.com

### 2. Install dependencies

```bash
npm install
```

### 3. Create Supabase database tables

Run these SQL commands in your Supabase dashboard (SQL Editor):

```sql
-- Polls table
CREATE TABLE polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(10) UNIQUE NOT NULL,
  upload_token VARCHAR(64) UNIQUE NOT NULL,
  is_upload_open BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Images table
CREATE TABLE images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  rating INTEGER DEFAULT 1200,
  wins INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  uploader_hash VARCHAR(64),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Votes table
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  winner_image_id UUID NOT NULL REFERENCES images(id) ON DELETE CASCADE,
  loser_image_id UUID NOT NULL REFERENCES images(id) ON DELETE CASCADE,
  voter_hash VARCHAR(64) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Create indexes for better query performance
CREATE INDEX idx_images_poll_id ON images(poll_id);
CREATE INDEX idx_votes_poll_id ON votes(poll_id);
CREATE INDEX idx_votes_voter_hash ON votes(voter_hash);
```

### 4. Set up Storage bucket in Supabase

In your Supabase dashboard:
1. Go to Storage
2. Create a new bucket called `poll-images`
3. Make it public (allow public access)

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How it works

1. **Create**: Click "Create Poll" on the homepage
2. **Upload**: You'll be redirected to upload page with a unique token
3. **Share**: Share the voting link (e.g., `/[slug]`) with others
4. **Vote**: Voters see two images side-by-side and click to vote
5. **Rating**: Images are ranked using ELO rating system

## Architecture

- **Frontend**: Next.js 16 with React 19
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **Storage**: Supabase Storage
- **Styling**: Tailwind CSS

## Key Features

- ✅ Anonymous voting (no signup)
- ✅ ELO rating system
- ✅ Rate limiting (10 votes per hour per voter)
- ✅ Responsive design (mobile & desktop)
- ✅ Image upload with preview
- ✅ Unique tokens for upload security

## Deploying to Production

When ready to deploy to hosted environments:

1. **Vercel** (recommended):
   ```bash
   npm install -g vercel
   vercel
   ```
   Add environment variables in Vercel dashboard

2. **Other platforms** (Railway, Render, etc.):
   - Build: `npm run build`
   - Start: `npm run start`
   - Set environment variables in platform settings

The code is already configured to work with both local and hosted environments!

## Environment Variables

Required:
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key (server-side only)

Optional (for hosted deployment):
- `NEXT_PUBLIC_API_URL` - Your app's hosted URL
