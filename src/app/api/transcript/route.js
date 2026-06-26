import { YoutubeTranscript } from "youtube-transcript";
import { extractVideoId } from "../../../lib/extractVideoId";

export async function POST(req) {
  try {
    const { url } = await req.json();

    const videoId = extractVideoId(url);

    if (!videoId) {
      return Response.json(
        { success: false, message: "Invalid YouTube URL" },
        { status: 400 }
      );
    }

    const transcript = await YoutubeTranscript.fetchTranscript(videoId);

    return Response.json({
      success: true,
      transcript,
    });
  } catch (error) {
    console.log(error);

    return Response.json(
      { success: false, message: "Transcript not available" },
      { status: 500 }
    );
  }
}