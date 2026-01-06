import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { calculateElo } from '@/lib/elo';
import { generateVoterHash, getClientIP, getUserAgent, isWithinRateLimit } from '@/lib/abuse';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pollId, winnerId, loserId } = body;

    if (!pollId || !winnerId || !loserId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Generate voter hash for rate limiting
    const ip = getClientIP(request);
    const userAgent = getUserAgent(request);
    const voterHash = generateVoterHash(ip, userAgent, pollId);

    // Check rate limiting
    const { data: recentVotes, error: recentError } = await supabaseAdmin
      .from('votes')
      .select('created_at')
      .eq('voter_hash', voterHash)
      .eq('poll_id', pollId)
      .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())
      .limit(10);

    if (recentError) {
      console.error('Error checking rate limit:', recentError);
      return NextResponse.json(
        { error: 'Failed to check rate limit' },
        { status: 500 }
      );
    }

    if (!isWithinRateLimit(recentVotes?.map(v => v.created_at) || [])) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Max 10 votes per hour.' },
        { status: 429 }
      );
    }

    // Get both images with their current ratings
    const { data: images, error: imagesError } = await supabaseAdmin
      .from('images')
      .select('id, rating, poll_id')
      .in('id', [winnerId, loserId]);

    if (imagesError || !images || images.length !== 2) {
      return NextResponse.json(
        { error: 'Failed to fetch images' },
        { status: 500 }
      );
    }

    const winnerImage = images.find(img => img.id === winnerId);
    const loserImage = images.find(img => img.id === loserId);

    if (!winnerImage || !loserImage) {
      return NextResponse.json(
        { error: 'Images not found' },
        { status: 404 }
      );
    }

    // Calculate new ELO ratings
    const { newRatingA, newRatingB } = calculateElo(
      winnerImage.rating,
      loserImage.rating,
      true // winner won
    );

    // Update ratings
    const { error: updateError } = await supabaseAdmin
      .from('images')
      .update({
        rating: newRatingA,
        wins: supabaseAdmin.from('images').rpc('increment', {
          id: winnerId,
          column: 'wins',
          amount: 1
        })
      })
      .eq('id', winnerId);

    const { error: updateError2 } = await supabaseAdmin
      .from('images')
      .update({
        rating: newRatingB,
        losses: supabaseAdmin.from('images').rpc('increment', {
          id: loserId,
          column: 'losses',
          amount: 1
        })
      })
      .eq('id', loserId);

    if (updateError || updateError2) {
      console.error('Error updating ratings:', updateError || updateError2);
    }

    // Record the vote
    const { data: vote, error: voteError } = await supabaseAdmin
      .from('votes')
      .insert({
        poll_id: pollId,
        winner_image_id: winnerId,
        loser_image_id: loserId,
        voter_hash: voterHash
      })
      .select()
      .single();

    if (voteError) {
      console.error('Error recording vote:', voteError);
      return NextResponse.json(
        { error: 'Failed to record vote' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      vote,
      newRatings: {
        winner: newRatingA,
        loser: newRatingB
      }
    });

  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
