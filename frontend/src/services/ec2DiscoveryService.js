import api from './api'

// --------------------------------------------------
// Fetch EC2 instances from a single AWS region
// --------------------------------------------------
export const getEc2Instances = async (region = 'us-east-1') => {
  const response = await api.get('/ec2/instances', {
    params: { region },
  })

  return response.data
}

// --------------------------------------------------
// Fetch all available AWS regions
// --------------------------------------------------
export const getAvailableAwsRegions = async () => {
  const response = await api.get('/ec2/regions')

  return response.data
}

// --------------------------------------------------
// Fetch EC2 instances from multiple AWS regions
// --------------------------------------------------
export const getEc2InstancesMultiRegion = async (regions) => {
  const params = new URLSearchParams()

  // Add each region as a repeated query parameter
  regions.forEach((region) => {
    params.append('regions', region)
  })

  const response = await api.get('/ec2/instances/multi', {
    params,
  })

  return response.data
}