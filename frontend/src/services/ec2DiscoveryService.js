
import api from './api'

export const getEc2Instances = async (region = 'us-east-1') => {
  const response = await api.get('/ec2/instances', {
    params: { region },
  })

  return response.data
}
