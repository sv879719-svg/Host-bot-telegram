import Docker from 'dockerode';

const docker = new Docker();

// Interface for running code securely in Docker
export const runContainer = async (
  username: string,
  image: string,
  command: string[]
) => {
  const container = await docker.createContainer({
    Image: image,
    Cmd: command,
    name: `cloudbot_${username}`,
    HostConfig: {
      Memory: 256 * 1024 * 1024, // 256MB limit
      NetworkMode: 'bridge', // Allows internet access for bots
    },
  });
  await container.start();
  return container.id;
};

export const stopContainer = async (containerId: string) => {
  try {
    const container = docker.getContainer(containerId);
    await container.stop();
    await container.remove();
    return true;
  } catch (error) {
    console.error('Error stopping container:', error);
    return false;
  }
};
