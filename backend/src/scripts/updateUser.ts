import { db } from '../config/db';

async function main() {
  const emojiAvatarUrl = 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=SanjayYadav';

  await db.user.updateMany({
    data: {
      name: 'Sanjay Yadav',
      picture: emojiAvatarUrl,
    },
  });

  console.log('Successfully updated all user records to Sanjay Yadav with emoji avatar!');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
