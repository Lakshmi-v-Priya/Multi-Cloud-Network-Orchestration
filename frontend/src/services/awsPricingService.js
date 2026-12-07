
import api from './api'

// Retrieve EC2 On-Demand pricing for multiple instance types
// across multiple AWS regions.
export const getAwsEc2Pricing = async ({
  instanceTypes,
  regions,
  operatingSystem = 'Linux',
}) => {
  const params = new URLSearchParams()

  // Append repeated instance_types parameters.
  instanceTypes.forEach((instanceType) => {
    params.append('instance_types', instanceType)
  })

  // Append repeated regions parameters.
  regions.forEach((region) => {
    params.append('regions', region)
  })

  // Add operating system.
  params.append('operating_system', operatingSystem)

  const response = await api.get('/aws-pricing/ec2', {
    params,
  })

  return response.data
}
